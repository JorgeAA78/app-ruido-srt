import { getServerEnv } from "@/config/env";
import {
  BillingOption,
  getPriceForBillingOption,
  getTierForBillingOption,
  MEMBERSHIP_LABELS,
  PlanTier,
} from "@/config/plans";
import {
  getAuthenticatedSupabaseUser,
  getSupabaseAdminClient,
} from "@/lib/supabaseServer";
import {
  buildCancellationEmailHtml,
  sendResendEmail,
} from "@/services/emailService";
import { formatDateAr } from "@/utils/formatters";
import {
  createDefaultFreeSession,
  encodeSubscriptionToken,
  getActivePlanTier,
  isActiveProSession,
  SUBSCRIPTION_COOKIE_NAME,
  SubscriptionSession,
  verifySubscriptionToken,
} from "@/utils/subscriptionToken";
import { NextRequest } from "next/server";

export interface SubscriberDetails {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  dniCuit?: string;
}

export function getSubscriptionFromRequest(request: NextRequest): SubscriptionSession {
  const token = request.cookies.get(SUBSCRIPTION_COOKIE_NAME)?.value;
  return verifySubscriptionToken(token);
}

/**
 * Resuelve la suscripción/membresía real de la petición:
 * 1) Si el usuario está autenticado en Supabase Auth, consulta `public.user_subscriptions` bajo RLS.
 * 2) Si es usuario invitado (sin login), valida la cookie HttpOnly firmada con HMAC-SHA256.
 */
export async function resolveRequestSubscription(
  request: NextRequest
): Promise<{ session: SubscriptionSession; userId: string | null; email: string | null }> {
  const auth = await getAuthenticatedSupabaseUser(request);

  if (auth) {
    const { user, client } = auth;
    const [{ data }, { data: unlockedRows }] = await Promise.all([
      client
        .from("user_subscriptions")
        .select(
          "plan_tier, status, billing_cycle, report_credits, provider, external_subscription_id, current_period_end, updated_at"
        )
        .eq("user_id", user.id)
        .maybeSingle(),
      client
        .from("unlocked_reports")
        .select("protocol_id, cuit_normalized, cuit_formatted, razon_social, unlocked_at")
        .eq("user_id", user.id)
        .order("unlocked_at", { ascending: false }),
    ]);

    const unlockedReports = (unlockedRows ?? []).map((r) => ({
      protocolId: String(r.protocol_id),
      cuitNormalized: String(r.cuit_normalized),
      cuitFormatted: String(r.cuit_formatted ?? ""),
      razonSocial: String(r.razon_social ?? ""),
      unlockedAt: String(r.unlocked_at),
    }));

    if (
      data &&
      (data.plan_tier === "pro" || data.plan_tier === "single_report") &&
      data.status === "active"
    ) {
      const expired =
        data.current_period_end &&
        new Date(data.current_period_end).getTime() < Date.now();

      if (!expired) {
        const extSubId =
          typeof data.external_subscription_id === "string"
            ? data.external_subscription_id.trim()
            : "";
        const autoRenew = Boolean(
          extSubId &&
            !extSubId.startsWith("canceled:") &&
            data.billing_cycle === "monthly" &&
            data.plan_tier === "pro"
        );
        return {
          userId: user.id,
          email: user.email ?? null,
          session: {
            plan: data.plan_tier as PlanTier,
            status: "active",
            billingCycle: (data.billing_cycle as BillingOption | null) ?? "monthly",
            autoRenew,
            reportCredits: typeof data.report_credits === "number" ? data.report_credits : 0,
            unlockedReports,
            provider: "supabase",
            subscriberEmail: user.email ?? null,
            expiresAt: data.current_period_end ?? null,
            issuedAt: data.updated_at ?? new Date().toISOString(),
          },
        };
      }
    }

    return {
      userId: user.id,
      email: user.email ?? null,
      session: {
        ...createDefaultFreeSession(),
        unlockedReports,
        subscriberEmail: user.email ?? null,
      },
    };
  }

  const cookieSession = getSubscriptionFromRequest(request);
  return {
    userId: null,
    email: cookieSession.subscriberEmail,
    session: cookieSession,
  };
}

export async function isRequestProSubscriber(request: NextRequest): Promise<boolean> {
  const { session } = await resolveRequestSubscription(request);
  return isActiveProSession(session);
}

export async function getRequestPlanTier(request: NextRequest): Promise<PlanTier> {
  const { session } = await resolveRequestSubscription(request);
  return getActivePlanTier(session);
}

/**
 * Actualiza el registro de suscripción del usuario en `public.user_subscriptions` (solo servidor)
 * guardando membresía, créditos de informe, nombre, apellido, email, teléfono, DNI/CUIT y monto abonado.
 */
export async function upsertSupabaseUserSubscription(params: {
  userId: string;
  planTier: PlanTier;
  status: "active" | "inactive" | "canceled";
  billingCycle: BillingOption | null;
  reportCredits?: number;
  addReportCredits?: number;
  provider: "free" | "manual" | "mercadopago";
  externalSubscriptionId?: string | null;
  expiresAt: string | null;
  amountArs?: number;
  lastPaymentId?: string | null;
  subscriber?: SubscriberDetails;
}): Promise<boolean> {
  const admin = getSupabaseAdminClient();
  if (!admin) return false;

  const firstName = (params.subscriber?.firstName ?? "").trim().slice(0, 80);
  const lastName = (params.subscriber?.lastName ?? "").trim().slice(0, 80);
  const fullName = `${firstName} ${lastName}`.trim();
  const email = (params.subscriber?.email ?? "").trim().slice(0, 254);
  const phone = (params.subscriber?.phone ?? "").trim().slice(0, 40);
  const dniCuit = (params.subscriber?.dniCuit ?? "").trim().slice(0, 30);

  let nextCredits = params.reportCredits;
  if (typeof params.addReportCredits === "number" && params.addReportCredits > 0) {
    const { data: current } = await admin
      .from("user_subscriptions")
      .select("report_credits")
      .eq("user_id", params.userId)
      .maybeSingle();
    const existing = typeof current?.report_credits === "number" ? current.report_credits : 0;
    nextCredits = existing + params.addReportCredits;
  }

  const row: Record<string, unknown> = {
    user_id: params.userId,
    plan_tier: params.planTier,
    status: params.status,
    billing_cycle: params.billingCycle,
    provider: params.provider,
    current_period_end: params.expiresAt,
  };

  if (typeof nextCredits === "number") row.report_credits = nextCredits;
  if (params.externalSubscriptionId !== undefined) {
    row.external_subscription_id = params.externalSubscriptionId;
  }
  if (firstName) row.subscriber_first_name = firstName;
  if (lastName) row.subscriber_last_name = lastName;
  if (fullName) row.subscriber_full_name = fullName;
  if (email) row.subscriber_email = email;
  if (phone) row.subscriber_phone = phone;
  if (dniCuit) row.subscriber_dni_cuit = dniCuit;
  if (typeof params.amountArs === "number") row.amount_ars = params.amountArs;
  if (params.lastPaymentId) {
    row.last_payment_id = params.lastPaymentId;
    row.last_payment_at = new Date().toISOString();
  }

  const { error } = await admin
    .from("user_subscriptions")
    .upsert(row, { onConflict: "user_id" });

  if (!error && (firstName || lastName || phone || dniCuit || email)) {
    const profilePatch: Record<string, unknown> = { user_id: params.userId };
    if (firstName) profilePatch.first_name = firstName;
    if (lastName) profilePatch.last_name = lastName;
    if (email) profilePatch.email = email;
    if (phone) profilePatch.phone = phone;
    if (dniCuit) profilePatch.dni_cuit = dniCuit;
    await admin.from("user_profiles").upsert(profilePatch, { onConflict: "user_id" });
  }

  return !error;
}

export function getDurationDaysForBillingOption(option: BillingOption): number {
  if (option === "annual") return 365;
  if (option === "monthly") return 30;
  return 15; // "Por 1 Informe": habilitado durante 15 días para completar y descargar el informe sin apuro
}

export function createDemoPaidSession(
  billingOption: BillingOption,
  email?: string
): { session: SubscriptionSession; token: string } {
  const days = getDurationDaysForBillingOption(billingOption);
  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
  const tier = getTierForBillingOption(billingOption);
  const session: SubscriptionSession = {
    plan: tier,
    status: "active",
    billingCycle: billingOption,
    reportCredits: billingOption === "single_report" ? 1 : 0,
    unlockedReports: [],
    provider: "demo",
    subscriberEmail: email?.trim() || "suscriptor@demo.local",
    expiresAt,
    issuedAt: new Date().toISOString(),
  };
  return { session, token: encodeSubscriptionToken(session) };
}

export function createFreeDowngradeSession(): {
  session: SubscriptionSession;
  token: string;
} {
  const session = createDefaultFreeSession();
  return { session, token: encodeSubscriptionToken(session) };
}

/**
 * Crea una preferencia de pago en Mercado Pago (Checkout Pro) para cualquiera de las 3 opciones pagas:
 * - single_report ($10.000)
 * - monthly ($20.000)
 * - annual ($200.000)
 */
export async function createMercadoPagoCheckout(params: {
  billingOption: BillingOption;
  userId?: string | null;
  subscriber?: SubscriberDetails;
}): Promise<{ checkoutUrl: string; preferenceId: string }> {
  const { mercadoPagoAccessToken, appUrl } = getServerEnv();
  if (!mercadoPagoAccessToken) {
    throw new Error("MERCADO_PAGO_ACCESS_TOKEN no está configurado.");
  }

  const unitPrice = getPriceForBillingOption(params.billingOption);
  const label = MEMBERSHIP_LABELS[params.billingOption];
  const title = `App Ruido SRT 85/12 — ${label}`;

  const isHttpsPublic = appUrl.startsWith("https://");
  const firstName = (params.subscriber?.firstName ?? "").trim().slice(0, 80);
  const lastName = (params.subscriber?.lastName ?? "").trim().slice(0, 80);
  const email = (params.subscriber?.email ?? "").trim().slice(0, 254);
  const phone = (params.subscriber?.phone ?? "").trim().slice(0, 40);
  const dniCuit = (params.subscriber?.dniCuit ?? "").trim().slice(0, 30);

  const payer: Record<string, unknown> = {};
  if (firstName) payer.name = firstName;
  if (lastName) payer.surname = lastName;
  if (email) payer.email = email;

  const preferenceBody: Record<string, unknown> = {
    items: [
      {
        id: `app-ruido-${params.billingOption}`,
        title,
        quantity: 1,
        currency_id: "ARS",
        unit_price: unitPrice,
      },
    ],
    payer: Object.keys(payer).length > 0 ? payer : undefined,
    back_urls: {
      success: `${appUrl}/?subscription=success`,
      failure: `${appUrl}/?subscription=failure`,
      pending: `${appUrl}/?subscription=pending`,
    },
    metadata: {
      plan: getTierForBillingOption(params.billingOption),
      billingCycle: params.billingOption,
      user_id: params.userId ?? null,
      first_name: firstName,
      last_name: lastName,
      email,
      phone,
      dni_cuit: dniCuit,
    },
  };

  if (isHttpsPublic) {
    preferenceBody.auto_return = "approved";
    preferenceBody.notification_url = `${appUrl}/api/webhooks/mercadopago`;
  }

  const response = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${mercadoPagoAccessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(preferenceBody),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => "");
    console.error(`[MercadoPago] Preference HTTP ${response.status}:`, errBody.slice(0, 200));
    throw new Error("No se pudo iniciar el checkout con Mercado Pago.");
  }

  const data = (await response.json()) as { id: string; init_point: string };
  return { checkoutUrl: data.init_point, preferenceId: data.id };
}

/**
 * Crea una suscripción recurrente con débito automático mensual en Mercado Pago (Preapproval)
 * para el Abono Mensual Pro ($20.000 ARS/mes).
 * El cliente autoriza el débito en Mercado Pago y puede cancelarlo cuando quiera.
 */
export async function createMercadoPagoPreapproval(params: {
  userId: string;
  subscriber: SubscriberDetails;
}): Promise<{ checkoutUrl: string; preapprovalId: string }> {
  const { mercadoPagoAccessToken, appUrl } = getServerEnv();
  if (!mercadoPagoAccessToken) {
    throw new Error("MERCADO_PAGO_ACCESS_TOKEN no está configurado.");
  }

  const email = (params.subscriber.email ?? "").trim().toLowerCase().slice(0, 254);
  if (!email || !email.includes("@")) {
    throw new Error("Ingresá un email válido para autorizar el débito automático mensual.");
  }

  const monthlyPrice = getPriceForBillingOption("monthly");
  const preapprovalBody = {
    reason: "App Ruido SRT 85/12 — Abono Mensual Pro (Débito Automático)",
    external_reference: params.userId,
    payer_email: email,
    auto_recurring: {
      frequency: 1,
      frequency_type: "months",
      transaction_amount: monthlyPrice,
      currency_id: "ARS",
    },
    back_url: `${appUrl}/?subscription=preapproval_return`,
    status: "pending",
  };

  const response = await fetch("https://api.mercadopago.com/preapproval", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${mercadoPagoAccessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(preapprovalBody),
  });

  if (!response.ok) {
    const errBody = await response.text().catch(() => "");
    console.error(`[MercadoPago] Preapproval HTTP ${response.status}:`, errBody.slice(0, 240));
    throw new Error(
      "No se pudo iniciar la suscripción automática con Mercado Pago. Verificá tu email o intentá nuevamente."
    );
  }

  const data = (await response.json()) as { id: string; init_point: string };
  return { checkoutUrl: data.init_point, preapprovalId: data.id };
}

/**
 * Verifica el estado real de una suscripción recurrente (`preapproval`) en Mercado Pago
 * al regresar el usuario a la app, y activa el Plan Pro si está `authorized` y coincide el `user_id`.
 */
export async function syncMercadoPagoPreapproval(params: {
  preapprovalId: string;
  expectedUserId: string;
}): Promise<{ activated: boolean; status: string }> {
  const { mercadoPagoAccessToken } = getServerEnv();
  if (!mercadoPagoAccessToken) {
    throw new Error("Pasarela no configurada.");
  }

  const cleanId = params.preapprovalId.trim();
  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(cleanId)) {
    throw new Error("Identificador de suscripción inválido.");
  }

  const response = await fetch(`https://api.mercadopago.com/preapproval/${cleanId}`, {
    headers: { Authorization: `Bearer ${mercadoPagoAccessToken}` },
  });

  if (!response.ok) {
    throw new Error("No se pudo verificar el estado de la suscripción en Mercado Pago.");
  }

  const preapproval = (await response.json()) as {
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

  if (preapproval.external_reference !== params.expectedUserId) {
    throw new Error("La suscripción consultada no pertenece a esta cuenta.");
  }

  const amount = Number(preapproval.auto_recurring?.transaction_amount ?? 0);
  const currency = preapproval.auto_recurring?.currency_id ?? "";
  const minMonthly = getPriceForBillingOption("monthly");

  if (preapproval.status === "authorized" && amount >= minMonthly && currency === "ARS") {
    const admin = getSupabaseAdminClient();
    let subscriber: SubscriberDetails = { email: preapproval.payer_email ?? "" };
    if (admin) {
      const { data: prof } = await admin
        .from("user_profiles")
        .select("first_name, last_name, email, phone, dni_cuit")
        .eq("user_id", params.expectedUserId)
        .maybeSingle();
      if (prof) {
        subscriber = {
          firstName: prof.first_name ?? "",
          lastName: prof.last_name ?? "",
          email: prof.email || preapproval.payer_email || "",
          phone: prof.phone ?? "",
          dniCuit: prof.dni_cuit ?? "",
        };
      }
    }

    const fallbackEnd = Date.now() + 32 * 24 * 60 * 60 * 1000;
    const nextPayMs = preapproval.next_payment_date
      ? new Date(preapproval.next_payment_date).getTime()
      : 0;
    const periodEnd = new Date(
      Math.max(fallbackEnd, Number.isFinite(nextPayMs) ? nextPayMs + 2 * 24 * 60 * 60 * 1000 : 0)
    ).toISOString();

    await upsertSupabaseUserSubscription({
      userId: params.expectedUserId,
      planTier: "pro",
      status: "active",
      billingCycle: "monthly",
      provider: "mercadopago",
      externalSubscriptionId: preapproval.id,
      expiresAt: periodEnd,
      amountArs: amount,
      subscriber,
    });

    return { activated: true, status: preapproval.status };
  }

  return { activated: false, status: preapproval.status };
}

/**
 * Cancela la renovación automática en Mercado Pago (`PUT /preapproval/{id}`) para el usuario autenticado.
 * Conserva el acceso Pro hasta la fecha de vencimiento ya abonada (`current_period_end`).
 */
export async function cancelMercadoPagoPreapproval(userId: string): Promise<{
  cancelled: boolean;
  expiresAt: string | null;
}> {
  const { mercadoPagoAccessToken, resendApiKey, appUrl } = getServerEnv();
  const admin = getSupabaseAdminClient();
  if (!mercadoPagoAccessToken || !admin) {
    throw new Error("Servicio de suscripciones no disponible.");
  }

  const { data: sub } = await admin
    .from("user_subscriptions")
    .select(
      "external_subscription_id, current_period_end, subscriber_full_name, subscriber_email"
    )
    .eq("user_id", userId)
    .maybeSingle();

  const extId =
    typeof sub?.external_subscription_id === "string"
      ? sub.external_subscription_id.trim()
      : "";

  if (!extId || extId.startsWith("canceled:")) {
    throw new Error("No tenés una renovación automática activa para cancelar.");
  }

  if (!/^[a-zA-Z0-9_-]{8,64}$/.test(extId)) {
    throw new Error("Identificador de suscripción inválido.");
  }

  const mpRes = await fetch(`https://api.mercadopago.com/preapproval/${extId}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${mercadoPagoAccessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status: "cancelled" }),
  });

  if (!mpRes.ok) {
    const errText = await mpRes.text().catch(() => "");
    console.error(`[MercadoPago] Cancel preapproval HTTP ${mpRes.status}:`, errText.slice(0, 200));
    throw new Error(
      "No se pudo cancelar en Mercado Pago en este momento. También podés cancelarla desde tu app de Mercado Pago en «Suscripciones»."
    );
  }

  await admin
    .from("user_subscriptions")
    .update({ external_subscription_id: `canceled:${extId}` })
    .eq("user_id", userId);

  const expiresAt = sub?.current_period_end ?? null;
  if (resendApiKey && sub?.subscriber_email) {
    const expiresAtDisplay = expiresAt
      ? formatDateAr(expiresAt.slice(0, 10))
      : "el cierre del período actual";
    await sendResendEmail({
      to: sub.subscriber_email,
      subject: "Renovación automática cancelada — App Ruido Laboral",
      html: buildCancellationEmailHtml({
        subscriberName: sub.subscriber_full_name || sub.subscriber_email,
        expiresAtDisplay,
        appUrl,
      }),
    }).catch((err) =>
      console.error("[Subscription] Error enviando correo de baja:", err instanceof Error ? err.message : err)
    );
  }

  return { cancelled: true, expiresAt };
}
