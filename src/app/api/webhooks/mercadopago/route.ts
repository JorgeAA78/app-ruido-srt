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
  buildCancellationEmailHtml,
  buildPurchaseConfirmationEmailHtml,
  sendResendEmail,
} from "@/services/emailService";
import {
  getDurationDaysForBillingOption,
  SubscriberDetails,
  upsertSupabaseUserSubscription,
} from "@/services/subscriptionService";
import { formatDateAr } from "@/utils/formatters";
import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const NUMERIC_ID_REGEX = /^\d{1,20}$/;
const ALPHANUMERIC_ID_REGEX = /^[a-zA-Z0-9_-]{1,64}$/;

function verifyMercadoPagoSignature(
  request: NextRequest,
  resourceId: string,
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

  // Mercado Pago exige data.id en minúsculas si es alfanumérico (preapproval)
  const manifest = `id:${resourceId.toLowerCase()};request-id:${xRequestId};ts:${ts};`;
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

async function loadUserProfileSubscriber(
  userId: string,
  fallbackEmail?: string
): Promise<SubscriberDetails> {
  const admin = getSupabaseAdminClient();
  if (!admin) return { email: fallbackEmail ?? "" };

  const { data } = await admin
    .from("user_profiles")
    .select("first_name, last_name, email, phone, dni_cuit")
    .eq("user_id", userId)
    .maybeSingle();

  return {
    firstName: (data?.first_name ?? "").trim(),
    lastName: (data?.last_name ?? "").trim(),
    email: (data?.email || fallbackEmail || "").trim(),
    phone: (data?.phone ?? "").trim(),
    dniCuit: (data?.dni_cuit ?? "").trim(),
  };
}

async function notifySaleEmails(params: {
  subscriber: SubscriberDetails;
  planLabel: string;
  amountArs: number;
  paymentId: string;
  expiresAtIso: string;
  includesAi: boolean;
  isRecurring: boolean;
}) {
  const { resendApiKey, adminNotificationEmail, appUrl } = getServerEnv();
  if (!resendApiKey) return;

  const fullName = `${params.subscriber.firstName ?? ""} ${params.subscriber.lastName ?? ""}`.trim();
  const email = params.subscriber.email ?? "";
  const expiresAtDisplay = formatDateAr(params.expiresAtIso.slice(0, 10));

  if (email) {
    await sendResendEmail({
      to: email,
      subject: `¡Membresía activada! ${params.planLabel} — App Ruido Laboral`,
      html: buildPurchaseConfirmationEmailHtml({
        subscriberName: fullName || email,
        planLabel: params.planLabel,
        amountArs: params.amountArs,
        paymentId: params.paymentId,
        expiresAtDisplay,
        includesAi: params.includesAi,
        isRecurring: params.isRecurring,
        appUrl,
      }),
    }).catch((err) =>
      console.error(
        "[Webhook] Error enviando correo al cliente:",
        err instanceof Error ? err.message : err
      )
    );
  }

  if (adminNotificationEmail) {
    await sendResendEmail({
      to: adminNotificationEmail,
      subject: `Nueva venta (${params.planLabel} · $${params.amountArs.toLocaleString("es-AR")}) — App Ruido`,
      html: buildAdminNewSaleEmailHtml({
        subscriberName: fullName,
        subscriberEmail: email,
        subscriberPhone: params.subscriber.phone ?? "",
        subscriberDniCuit: params.subscriber.dniCuit ?? "",
        planLabel: params.planLabel,
        amountArs: params.amountArs,
        paymentId: params.paymentId,
        expiresAtDisplay,
      }),
    }).catch((err) =>
      console.error(
        "[Webhook] Error enviando aviso al admin:",
        err instanceof Error ? err.message : err
      )
    );
  }
}

/**
 * Procesa eventos `subscription_preapproval` (Planes y suscripciones):
 * - `authorized`: activa el Abono Mensual Pro con débito automático.
 * - `cancelled` / `paused`: desactiva la renovación automática conservando el período ya abonado.
 */
async function handlePreapprovalEvent(
  preapprovalId: string,
  mercadoPagoAccessToken: string
): Promise<NextResponse> {
  const mpRes = await fetch(`https://api.mercadopago.com/preapproval/${preapprovalId}`, {
    headers: { Authorization: `Bearer ${mercadoPagoAccessToken}` },
  });

  if (!mpRes.ok) {
    return NextResponse.json(
      { error: "No se pudo verificar la suscripción en Mercado Pago." },
      { status: 502 }
    );
  }

  const preapproval = (await mpRes.json()) as {
    id: string;
    status: string;
    external_reference?: string;
    payer_email?: string;
    next_payment_date?: string;
    auto_recurring?: {
      transaction_amount?: number;
      currency_id?: string;
    };
  };

  const admin = getSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ received: true }, { status: 200 });
  }

  // Resolver userId por external_reference o buscando external_subscription_id existente
  let userId: string | null =
    typeof preapproval.external_reference === "string" &&
    UUID_REGEX.test(preapproval.external_reference)
      ? preapproval.external_reference
      : null;

  if (!userId) {
    const { data: existingSub } = await admin
      .from("user_subscriptions")
      .select("user_id")
      .eq("external_subscription_id", preapproval.id)
      .maybeSingle();
    if (existingSub?.user_id) {
      userId = String(existingSub.user_id);
    }
  }

  if (!userId) {
    return NextResponse.json({ received: true, ignored: true }, { status: 200 });
  }

  const subscriber = await loadUserProfileSubscriber(userId, preapproval.payer_email);
  const fullName = `${subscriber.firstName ?? ""} ${subscriber.lastName ?? ""}`.trim();
  const paidAmount = Number(preapproval.auto_recurring?.transaction_amount ?? 0);
  const currency = preapproval.auto_recurring?.currency_id ?? "ARS";

  if (preapproval.status === "authorized") {
    const minMonthly = getPriceForBillingOption("monthly");
    const eventKey = `preapproval:${preapproval.id}`;

    const { data: existingEvent } = await admin
      .from("payment_events")
      .select("id")
      .eq("provider", "mercadopago")
      .eq("external_payment_id", eventKey)
      .maybeSingle();

    await admin.from("payment_events").upsert(
      {
        user_id: userId,
        provider: "mercadopago",
        external_payment_id: eventKey,
        payer_name: fullName,
        payer_email: subscriber.email || null,
        payer_dni_cuit: subscriber.dniCuit ?? "",
        amount: paidAmount,
        currency,
        status: preapproval.status,
        raw_payload: preapproval,
      },
      { onConflict: "provider,external_payment_id" }
    );

    if (paidAmount >= minMonthly && currency === "ARS") {
      const fallbackEnd = Date.now() + 32 * 24 * 60 * 60 * 1000;
      const nextPayMs = preapproval.next_payment_date
        ? new Date(preapproval.next_payment_date).getTime()
        : 0;
      const periodEnd = new Date(
        Math.max(fallbackEnd, Number.isFinite(nextPayMs) ? nextPayMs + 2 * 24 * 60 * 60 * 1000 : 0)
      ).toISOString();

      await upsertSupabaseUserSubscription({
        userId,
        planTier: "pro",
        status: "active",
        billingCycle: "monthly",
        provider: "mercadopago",
        externalSubscriptionId: preapproval.id,
        expiresAt: periodEnd,
        amountArs: paidAmount,
        lastPaymentId: eventKey,
        subscriber,
      });

      if (!existingEvent) {
        await notifySaleEmails({
          subscriber,
          planLabel: `${MEMBERSHIP_LABELS.monthly} (Débito automático)`,
          amountArs: paidAmount,
          paymentId: preapproval.id,
          expiresAtIso: periodEnd,
          includesAi: true,
          isRecurring: true,
        });
      }
    }
  } else if (preapproval.status === "cancelled" || preapproval.status === "paused") {
    const { data: currentSub } = await admin
      .from("user_subscriptions")
      .select("external_subscription_id, current_period_end")
      .eq("user_id", userId)
      .maybeSingle();

    const alreadyCanceled =
      typeof currentSub?.external_subscription_id === "string" &&
      currentSub.external_subscription_id.startsWith("canceled:");

    const periodEndIso = currentSub?.current_period_end ?? null;
    const periodStillValid =
      periodEndIso && new Date(periodEndIso).getTime() > Date.now();

    await admin
      .from("user_subscriptions")
      .update({
        external_subscription_id: `canceled:${preapproval.id}`,
        status: periodStillValid ? "active" : "canceled",
        plan_tier: periodStillValid ? "pro" : "free",
      })
      .eq("user_id", userId);

    const { resendApiKey, appUrl } = getServerEnv();
    if (!alreadyCanceled && resendApiKey && subscriber.email) {
      const expiresAtDisplay = periodEndIso
        ? formatDateAr(periodEndIso.slice(0, 10))
        : "el cierre del período actual";
      await sendResendEmail({
        to: subscriber.email,
        subject: "Renovación automática cancelada — App Ruido Laboral",
        html: buildCancellationEmailHtml({
          subscriberName: fullName || subscriber.email,
          expiresAtDisplay,
          appUrl,
        }),
      }).catch((err) =>
        console.error(
          "[Webhook] Error enviando correo de baja:",
          err instanceof Error ? err.message : err
        )
      );
    }
  }

  return NextResponse.json({ received: true }, { status: 200 });
}

/**
 * Procesa eventos `subscription_authorized_payment` (cobro mensual automático recurrente):
 * Extiende la vigencia del Abono Mensual Pro por un nuevo ciclo y notifica por email.
 */
async function handleAuthorizedPaymentEvent(
  authorizedPaymentId: string,
  mercadoPagoAccessToken: string
): Promise<NextResponse> {
  const mpRes = await fetch(
    `https://api.mercadopago.com/authorized_payments/${authorizedPaymentId}`,
    {
      headers: { Authorization: `Bearer ${mercadoPagoAccessToken}` },
    }
  );

  if (!mpRes.ok) {
    return NextResponse.json(
      { error: "No se pudo verificar el cobro recurrente en Mercado Pago." },
      { status: 502 }
    );
  }

  const authPay = (await mpRes.json()) as {
    id: string | number;
    status?: string;
    preapproval_id?: string;
    external_reference?: string;
    transaction_amount?: number;
    currency_id?: string;
    payment?: {
      id?: string | number;
      status?: string;
    };
  };

  const isApproved =
    authPay.payment?.status === "approved" || authPay.status === "processed";
  const admin = getSupabaseAdminClient();
  if (!isApproved || !admin) {
    return NextResponse.json({ received: true }, { status: 200 });
  }

  let userId: string | null =
    typeof authPay.external_reference === "string" &&
    UUID_REGEX.test(authPay.external_reference)
      ? authPay.external_reference
      : null;

  if (!userId && authPay.preapproval_id) {
    const { data: sub } = await admin
      .from("user_subscriptions")
      .select("user_id")
      .eq("external_subscription_id", authPay.preapproval_id)
      .maybeSingle();
    if (sub?.user_id) userId = String(sub.user_id);
  }

  if (!userId) {
    return NextResponse.json({ received: true, ignored: true }, { status: 200 });
  }

  const paymentIdKey = authPay.payment?.id
    ? String(authPay.payment.id)
    : `authpay:${authPay.id}`;

  const { data: existingEvent } = await admin
    .from("payment_events")
    .select("id")
    .eq("provider", "mercadopago")
    .eq("external_payment_id", paymentIdKey)
    .maybeSingle();

  const subscriber = await loadUserProfileSubscriber(userId);
  const fullName = `${subscriber.firstName ?? ""} ${subscriber.lastName ?? ""}`.trim();
  const paidAmount = Number(authPay.transaction_amount ?? 0);
  const currency = authPay.currency_id ?? "ARS";

  await admin.from("payment_events").upsert(
    {
      user_id: userId,
      provider: "mercadopago",
      external_payment_id: paymentIdKey,
      payer_name: fullName,
      payer_email: subscriber.email || null,
      payer_dni_cuit: subscriber.dniCuit ?? "",
      amount: paidAmount,
      currency,
      status: "approved",
      raw_payload: authPay,
    },
    { onConflict: "provider,external_payment_id" }
  );

  const minMonthly = getPriceForBillingOption("monthly");
  if (paidAmount >= minMonthly && currency === "ARS") {
    const periodEnd = new Date(Date.now() + 32 * 24 * 60 * 60 * 1000).toISOString();

    await upsertSupabaseUserSubscription({
      userId,
      planTier: "pro",
      status: "active",
      billingCycle: "monthly",
      provider: "mercadopago",
      externalSubscriptionId: authPay.preapproval_id ?? undefined,
      expiresAt: periodEnd,
      amountArs: paidAmount,
      lastPaymentId: paymentIdKey,
      subscriber,
    });

    if (!existingEvent) {
      await notifySaleEmails({
        subscriber,
        planLabel: `${MEMBERSHIP_LABELS.monthly} (Renovación automática)`,
        amountArs: paidAmount,
        paymentId: paymentIdKey,
        expiresAtIso: periodEnd,
        includesAi: true,
        isRecurring: true,
      });
    }
  }

  return NextResponse.json({ received: true }, { status: 200 });
}

/**
 * Webhook oficial de Mercado Pago:
 * Soporta tanto Checkout Pro (`payment`) como Suscripciones recurrentes (`subscription_preapproval`
 * y `subscription_authorized_payment`):
 * 1) Valida formato de ID (anti SSRF) y firma HMAC x-signature.
 * 2) Consulta el recurso real en la API de Mercado Pago y verifica monto/moneda.
 * 3) Registra idempotentemente en `payment_events`, `user_profiles` y `user_subscriptions`.
 * 4) Envía automáticamente correo al cliente + aviso al administrador vía Resend.
 */
export async function POST(request: NextRequest) {
  try {
    const { mercadoPagoAccessToken, mercadoPagoWebhookSecret } = getServerEnv();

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

    const eventType = String(
      body.type ?? request.nextUrl.searchParams.get("type") ?? ""
    ).trim();
    const rawId = String(
      body.data?.id ?? request.nextUrl.searchParams.get("data.id") ?? ""
    ).trim();

    if (!eventType || !rawId) {
      return NextResponse.json({ received: true, ignored: true }, { status: 200 });
    }

    // 1) Eventos de Suscripción Recurrente (Débito Automático Mensual)
    if (
      eventType === "subscription_preapproval" ||
      eventType === "subscription_authorized_payment"
    ) {
      if (!ALPHANUMERIC_ID_REGEX.test(rawId)) {
        return NextResponse.json(
          { error: "Identificador de suscripción inválido." },
          { status: 400 }
        );
      }

      if (
        mercadoPagoWebhookSecret &&
        !verifyMercadoPagoSignature(request, rawId, mercadoPagoWebhookSecret)
      ) {
        return NextResponse.json({ error: "Firma de webhook inválida." }, { status: 401 });
      }

      if (eventType === "subscription_preapproval") {
        return await handlePreapprovalEvent(rawId, mercadoPagoAccessToken);
      }
      return await handleAuthorizedPaymentEvent(rawId, mercadoPagoAccessToken);
    }

    // 2) Eventos de Pago Checkout Pro (`Pagos (legacy)` → type: "payment")
    if (eventType !== "payment") {
      return NextResponse.json({ received: true, ignored: true }, { status: 200 });
    }

    if (!NUMERIC_ID_REGEX.test(rawId)) {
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
      external_reference?: string;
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
      const paymentIdStr = String(payment.id);
      const { data: existingEvent } = await admin
        .from("payment_events")
        .select("id")
        .eq("provider", "mercadopago")
        .eq("external_payment_id", paymentIdStr)
        .maybeSingle();

      const candidateUserId =
        payment.metadata?.user_id || payment.external_reference || "";
      const validUuid = UUID_REGEX.test(candidateUserId);
      const resolvedUserId = validUuid ? candidateUserId : null;

      const billingOption = resolveBillingOption(
        payment.metadata?.billingCycle || payment.metadata?.billing_cycle
      );
      const planTier = getTierForBillingOption(billingOption);
      const expectedMinAmount = getPriceForBillingOption(billingOption);
      const paidAmount = Number(payment.transaction_amount ?? 0);

      const profileFallback = resolvedUserId
        ? await loadUserProfileSubscriber(resolvedUserId, payment.payer?.email)
        : {};

      const firstName =
        payment.metadata?.first_name?.trim() ||
        profileFallback.firstName ||
        payment.payer?.first_name?.trim() ||
        "";
      const lastName =
        payment.metadata?.last_name?.trim() ||
        profileFallback.lastName ||
        payment.payer?.last_name?.trim() ||
        "";
      const fullName = `${firstName} ${lastName}`.trim();
      const email =
        payment.metadata?.email?.trim() ||
        profileFallback.email ||
        payment.payer?.email?.trim() ||
        "";
      const phone = payment.metadata?.phone?.trim() || profileFallback.phone || "";
      const dniCuit =
        payment.metadata?.dni_cuit?.trim() ||
        profileFallback.dniCuit ||
        payment.payer?.identification?.number?.trim() ||
        "";

      await admin.from("payment_events").upsert(
        {
          user_id: resolvedUserId,
          provider: "mercadopago",
          external_payment_id: paymentIdStr,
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

      if (validAmount && resolvedUserId) {
        const days = getDurationDaysForBillingOption(billingOption);
        const periodEnd = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

        await upsertSupabaseUserSubscription({
          userId: resolvedUserId,
          planTier,
          status: "active",
          billingCycle: billingOption,
          addReportCredits: billingOption === "single_report" ? 1 : 0,
          provider: "mercadopago",
          expiresAt: periodEnd,
          amountArs: paidAmount,
          lastPaymentId: paymentIdStr,
          subscriber: { firstName, lastName, email, phone, dniCuit },
        });

        if (!existingEvent) {
          await notifySaleEmails({
            subscriber: { firstName, lastName, email, phone, dniCuit },
            planLabel: MEMBERSHIP_LABELS[billingOption],
            amountArs: paidAmount,
            paymentId: paymentIdStr,
            expiresAtIso: periodEnd,
            includesAi: planTier === "pro",
            isRecurring: false,
          });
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
