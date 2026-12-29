import { getServerEnv } from "@/config/env";
import {
  BillingOption,
  getPriceForBillingOption,
  getTierForBillingOption,
  MEMBERSHIP_LABELS,
} from "@/config/plans";
import { getSupabaseAdminClient } from "@/lib/supabaseServer";
import {
  buildAdminNewSaleEmailHtml,
  buildPurchaseConfirmationEmailHtml,
  sendResendEmail,
} from "@/services/emailService";
import {
  getDurationDaysForBillingOption,
  upsertSupabaseUserSubscription,
} from "@/services/subscriptionService";
import { formatDateAr } from "@/utils/formatters";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

function verifyMercadoPagoSignature(
  request: NextRequest,
  paymentId: string,
  webhookSecret: string
): boolean {
  const xSignature = request.headers.get("x-signature") ?? "";
  const xRequestId = request.headers.get("x-request-id") ?? "";
  if (!xSignature) return false;

  const parts = Object.fromEntries(
    xSignature.split(",").map((kv) => {
      const [k, v] = kv.trim().split("=");
      return [k, v];
    })
  );
  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1) return false;

  const manifest = `id:${paymentId};request-id:${xRequestId};ts:${ts};`;
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(manifest)
    .digest("hex");

  const a = Buffer.from(v1);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function resolveBillingOption(raw: unknown): BillingOption {
  if (raw === "single_report" || raw === "annual" || raw === "monthly") {
    return raw;
  }
  return "monthly";
}

/**
 * Webhook oficial de Mercado Pago:
 * 1) Valida paymentId estrictamente numérico (anti SSRF) y firma HMAC x-signature.
 * 2) Consulta el pago real en la API de Mercado Pago y verifica monto/moneda para las 3 opciones:
 *    - Por 1 Informe ($10.000)
 *    - Abono Mensual ($20.000)
 *    - Abono Anual ($200.000)
 * 3) Registra en `payment_events`, `user_profiles` y activa en `user_subscriptions`.
 * 4) Envía automáticamente correo de confirmación al cliente + aviso de venta al administrador vía Resend.
 */
export async function POST(request: NextRequest) {
  try {
    const {
      mercadoPagoAccessToken,
      mercadoPagoWebhookSecret,
      resendApiKey,
      adminNotificationEmail,
      appUrl,
    } = getServerEnv();

    if (!mercadoPagoAccessToken) {
      return NextResponse.json(
        { error: "Pasarela no configurada." },
        { status: 503 }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      type?: unknown;
      data?: { id?: unknown };
    };

    const rawId = body.data?.id !== undefined ? String(body.data.id).trim() : "";
    if (body.type !== "payment" || !rawId) {
      return NextResponse.json({ received: true, ignored: true }, { status: 200 });
    }

    if (!/^\d{1,20}$/.test(rawId)) {
      return NextResponse.json({ error: "Identificador de pago inválido." }, { status: 400 });
    }

    if (
      mercadoPagoWebhookSecret &&
      !verifyMercadoPagoSignature(request, rawId, mercadoPagoWebhookSecret)
    ) {
      return NextResponse.json({ error: "Firma de webhook inválida." }, { status: 401 });
    }

    const mpRes = await fetch(`https://api.mercadopago.com/v1/payments/${rawId}`, {
      headers: { Authorization: `Bearer ${mercadoPagoAccessToken}` },
    });

    if (!mpRes.ok) {
      return NextResponse.json(
        { error: "No se pudo verificar el pago en la pasarela." },
        { status: 502 }
      );
    }

    const payment = (await mpRes.json()) as {
      id: number;
      status: string;
      transaction_amount?: number;
      currency_id?: string;
      payer?: {
        email?: string;
        first_name?: string;
        last_name?: string;
        identification?: { number?: string };
      };
      metadata?: {
        billing_cycle?: string;
        billingCycle?: string;
        user_id?: string;
        first_name?: string;
        last_name?: string;
        email?: string;
        phone?: string;
        dni_cuit?: string;
      };
    };

    const admin = getSupabaseAdminClient();
    if (payment.status === "approved" && admin) {
      // Idempotencia: evitar enviar correos duplicados si Mercado Pago reintenta el mismo webhook
      const { data: existingEvent } = await admin
        .from("payment_events")
        .select("id")
        .eq("provider", "mercadopago")
        .eq("external_payment_id", String(payment.id))
        .maybeSingle();

      const billingOption = resolveBillingOption(
        payment.metadata?.billingCycle || payment.metadata?.billing_cycle
      );
      const planTier = getTierForBillingOption(billingOption);
      const expectedMinAmount = getPriceForBillingOption(billingOption);
      const paidAmount = Number(payment.transaction_amount ?? 0);

      const firstName =
        payment.metadata?.first_name?.trim() || payment.payer?.first_name?.trim() || "";
      const lastName =
        payment.metadata?.last_name?.trim() || payment.payer?.last_name?.trim() || "";
      const fullName = `${firstName} ${lastName}`.trim();
      const email = payment.metadata?.email?.trim() || payment.payer?.email?.trim() || "";
      const phone = payment.metadata?.phone?.trim() || "";
      const dniCuit =
        payment.metadata?.dni_cuit?.trim() ||
        payment.payer?.identification?.number?.trim() ||
        "";

      const validUuid =
        typeof payment.metadata?.user_id === "string" &&
        /^[0-9a-f-]{36}$/i.test(payment.metadata.user_id);

      await admin.from("payment_events").upsert(
        {
          user_id: validUuid ? payment.metadata!.user_id! : null,
          provider: "mercadopago",
          external_payment_id: String(payment.id),
          payer_name: fullName,
          payer_email: email || null,
          payer_dni_cuit: dniCuit,
          amount: paidAmount,
          currency: payment.currency_id ?? "ARS",
          status: payment.status,
          raw_payload: payment,
        },
        { onConflict: "provider,external_payment_id" }
      );

      const validAmount = paidAmount >= expectedMinAmount && payment.currency_id === "ARS";

      if (validAmount && validUuid) {
        const days = getDurationDaysForBillingOption(billingOption);
        const periodEnd = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

        await upsertSupabaseUserSubscription({
          userId: payment.metadata!.user_id!,
          planTier,
          status: "active",
          billingCycle: billingOption,
          addReportCredits: billingOption === "single_report" ? 1 : 0,
          provider: "mercadopago",
          expiresAt: periodEnd,
          amountArs: paidAmount,
          lastPaymentId: String(payment.id),
          subscriber: {
            firstName,
            lastName,
            email,
            phone,
            dniCuit,
          },
        });

        // Enviar correos automáticos por Resend SOLO la primera vez que se acredita este pago
        if (!existingEvent && resendApiKey) {
          const planLabel = MEMBERSHIP_LABELS[billingOption];
          const expiresAtDisplay = formatDateAr(periodEnd.slice(0, 10));

          if (email) {
            await sendResendEmail({
              to: email,
              subject: `¡Membresía activada! ${planLabel} — App Ruido Laboral`,
              html: buildPurchaseConfirmationEmailHtml({
                subscriberName: fullName || email,
                planLabel,
                amountArs: paidAmount,
                paymentId: String(payment.id),
                expiresAtDisplay,
                includesAi: planTier === "pro",
                appUrl,
              }),
            }).catch((err) =>
              console.error("[Webhook] Error enviando correo al cliente:", err instanceof Error ? err.message : err)
            );
          }

          if (adminNotificationEmail) {
            await sendResendEmail({
              to: adminNotificationEmail,
              subject: `Nueva venta (${planLabel} · $${paidAmount.toLocaleString("es-AR")}) — App Ruido`,
              html: buildAdminNewSaleEmailHtml({
                subscriberName: fullName,
                subscriberEmail: email,
                subscriberPhone: phone,
                subscriberDniCuit: dniCuit,
                planLabel,
                amountArs: paidAmount,
                paymentId: String(payment.id),
                expiresAtDisplay,
              }),
            }).catch((err) =>
              console.error("[Webhook] Error enviando aviso al admin:", err instanceof Error ? err.message : err)
            );
          }
        }
      }
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Error procesando notificación de pago." },
      { status: 500 }
    );
  }
}
