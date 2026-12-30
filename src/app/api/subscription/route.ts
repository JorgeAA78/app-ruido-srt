import { getServerEnv } from "@/config/env";
import {
  BillingOption,
  getEntitlements,
  getPriceForBillingOption,
  getTierForBillingOption,
} from "@/config/plans";
import { getSupabaseAdminClient } from "@/lib/supabaseServer";
import {
  cancelMercadoPagoPreapproval,
  createDemoPaidSession,
  createFreeDowngradeSession,
  createMercadoPagoCheckout,
  createMercadoPagoPreapproval,
  getDurationDaysForBillingOption,
  resolveRequestSubscription,
  SubscriberDetails,
  syncMercadoPagoPreapproval,
  upsertSupabaseUserSubscription,
} from "@/services/subscriptionService";
import { checkRateLimit, getClientIp } from "@/utils/rateLimiter";
import {
  getActivePlanTier,
  isActiveProSession,
  SUBSCRIPTION_COOKIE_NAME,
} from "@/utils/subscriptionToken";
import { NextRequest, NextResponse } from "next/server";

function parseBillingOption(raw: unknown): BillingOption {
  if (raw === "single_report" || raw === "annual" || raw === "monthly") {
    return raw;
  }
  return "monthly";
}

export async function GET(request: NextRequest) {
  const { session, userId } = await resolveRequestSubscription(request);
  const planTier = getActivePlanTier(session);
  const isPro = isActiveProSession(session);
  const { mercadoPagoAccessToken, allowDemoUpgrade } = getServerEnv();

  return NextResponse.json(
    {
      session,
      planTier,
      isPro,
      authenticatedUserId: userId,
      entitlements: getEntitlements(planTier),
      paymentGatewayConfigured: Boolean(mercadoPagoAccessToken),
      demoUpgradeEnabled: allowDemoUpgrade,
    },
    { status: 200 }
  );
}

export async function POST(request: NextRequest) {
  try {
    const ipLimit = checkRateLimit(`sub:ip:${getClientIp(request)}`, 15, 600_000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Demasiadas solicitudes de suscripción. Intentá nuevamente en unos minutos." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSeconds) } }
      );
    }

    const body = (await request.json().catch(() => ({}))) as {
      action?:
        | "checkout"
        | "activate_demo_pro"
        | "downgrade_free"
        | "cancel_auto_renew"
        | "sync_preapproval";
      billingCycle?: BillingOption;
      email?: string;
      preapprovalId?: string;
      subscriber?: SubscriberDetails;
    };

    const billingOption = parseBillingOption(body.billingCycle);
    const { mercadoPagoAccessToken, allowDemoUpgrade, appUrl } = getServerEnv();
    const { userId, email: authEmail } = await resolveRequestSubscription(request);

    const subscriber: SubscriberDetails = {
      firstName: body.subscriber?.firstName?.trim() || "",
      lastName: body.subscriber?.lastName?.trim() || "",
      email: authEmail || body.subscriber?.email?.trim() || body.email?.trim() || "",
      phone: body.subscriber?.phone?.trim() || "",
      dniCuit: body.subscriber?.dniCuit?.trim() || "",
    };

    if (
      userId &&
      (subscriber.firstName || subscriber.lastName || subscriber.phone || subscriber.dniCuit)
    ) {
      const admin = getSupabaseAdminClient();
      if (admin) {
        const patch: Record<string, unknown> = { user_id: userId };
        if (subscriber.firstName) patch.first_name = subscriber.firstName.slice(0, 80);
        if (subscriber.lastName) patch.last_name = subscriber.lastName.slice(0, 80);
        if (subscriber.email) patch.email = subscriber.email.slice(0, 254);
        if (subscriber.phone) patch.phone = subscriber.phone.slice(0, 40);
        if (subscriber.dniCuit) patch.dni_cuit = subscriber.dniCuit.slice(0, 30);
        await admin.from("user_profiles").upsert(patch, { onConflict: "user_id" });
      }
    }

    if (body.action === "downgrade_free") {
      if (userId) {
        await upsertSupabaseUserSubscription({
          userId,
          planTier: "free",
          status: "inactive",
          billingCycle: null,
          reportCredits: 0,
          provider: "free",
          expiresAt: null,
          subscriber,
        });
      }

      const { session, token } = createFreeDowngradeSession();
      const res = NextResponse.json({
        session: { ...session, subscriberEmail: subscriber.email || null },
        planTier: "free",
        isPro: false,
        entitlements: getEntitlements("free"),
      });
      res.cookies.set(SUBSCRIPTION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
      });
      return res;
    }

    if (body.action === "cancel_auto_renew") {
      if (!userId) {
        return NextResponse.json(
          { error: "Iniciá sesión para gestionar tu renovación automática." },
          { status: 401 }
        );
      }
      const result = await cancelMercadoPagoPreapproval(userId);
      const updated = await resolveRequestSubscription(request);
      return NextResponse.json(
        {
          cancelled: result.cancelled,
          expiresAt: result.expiresAt,
          session: updated.session,
          planTier: getActivePlanTier(updated.session),
          isPro: isActiveProSession(updated.session),
          entitlements: getEntitlements(getActivePlanTier(updated.session)),
        },
        { status: 200 }
      );
    }

    if (body.action === "sync_preapproval") {
      if (!userId || !body.preapprovalId) {
        return NextResponse.json({ synced: false }, { status: 400 });
      }
      const syncResult = await syncMercadoPagoPreapproval({
        preapprovalId: body.preapprovalId,
        expectedUserId: userId,
      });
      const updated = await resolveRequestSubscription(request);
      return NextResponse.json(
        {
          synced: true,
          activated: syncResult.activated,
          preapprovalStatus: syncResult.status,
          session: updated.session,
          planTier: getActivePlanTier(updated.session),
          isPro: isActiveProSession(updated.session),
          entitlements: getEntitlements(getActivePlanTier(updated.session)),
        },
        { status: 200 }
      );
    }

    if (body.action === "checkout" && mercadoPagoAccessToken) {
      // Abono Mensual con débito automático recurrente (Mercado Pago Preapproval) en producción HTTPS
      if (billingOption === "monthly" && appUrl.startsWith("https://")) {
        if (!userId) {
          return NextResponse.json(
            { error: "Iniciá sesión en tu cuenta antes de suscribirte al débito automático mensual." },
            { status: 401 }
          );
        }
        const { checkoutUrl, preapprovalId } = await createMercadoPagoPreapproval({
          userId,
          subscriber,
        });
        return NextResponse.json(
          {
            mode: "mercadopago",
            recurring: true,
            checkoutUrl,
            preapprovalId,
          },
          { status: 200 }
        );
      }

      // Pago único: Por 1 Informe ($10.000) o Abono Anual ($200.000) vía Checkout Pro
      const { checkoutUrl, preferenceId } = await createMercadoPagoCheckout({
        billingOption,
        userId,
        subscriber,
      });
      return NextResponse.json(
        { mode: "mercadopago", recurring: false, checkoutUrl, preferenceId },
        { status: 200 }
      );
    }

    if (
      body.action === "activate_demo_pro" ||
      (body.action === "checkout" && allowDemoUpgrade)
    ) {
      if (!allowDemoUpgrade) {
        return NextResponse.json(
          { error: "La activación de prueba está deshabilitada en producción." },
          { status: 403 }
        );
      }

      const amountArs = getPriceForBillingOption(billingOption);
      const tier = getTierForBillingOption(billingOption);
      const days = getDurationDaysForBillingOption(billingOption);

      const { session, token } = createDemoPaidSession(
        billingOption,
        subscriber.email || undefined
      );

      if (userId) {
        await upsertSupabaseUserSubscription({
          userId,
          planTier: tier,
          status: "active",
          billingCycle: billingOption,
          addReportCredits: billingOption === "single_report" ? 1 : 0,
          provider: "manual",
          expiresAt: session.expiresAt,
          amountArs,
          subscriber,
        });
        session.provider = "supabase";
      }

      const res = NextResponse.json({
        mode: "demo_activated",
        session,
        planTier: tier,
        isPro: tier === "pro",
        entitlements: getEntitlements(tier),
      });
      res.cookies.set(SUBSCRIPTION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 60 * 24 * days,
      });
      return res;
    }

    return NextResponse.json(
      { error: "Acción de suscripción no válida o pasarela no configurada." },
      { status: 400 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Error procesando la suscripción.",
      },
      { status: 500 }
    );
  }
}
