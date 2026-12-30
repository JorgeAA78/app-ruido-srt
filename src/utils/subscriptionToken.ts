import { getServerEnv } from "@/config/env";
import { BillingOption, PlanTier } from "@/config/plans";
import crypto from "node:crypto";

export const SUBSCRIPTION_COOKIE_NAME = "app_ruido_sub_v1";

export interface UnlockedReportRecord {
  protocolId: string;
  cuitNormalized: string;
  cuitFormatted: string;
  razonSocial: string;
  unlockedAt: string;
}

export interface SubscriptionSession {
  plan: PlanTier;
  status: "active" | "inactive" | "expired";
  billingCycle: BillingOption | null;
  autoRenew?: boolean;
  reportCredits: number;
  unlockedReports: UnlockedReportRecord[];
  provider: "free" | "demo" | "mercadopago" | "supabase";
  subscriberEmail: string | null;
  expiresAt: string | null;
  issuedAt: string;
}

export function createDefaultFreeSession(): SubscriptionSession {
  return {
    plan: "free",
    status: "inactive",
    billingCycle: null,
    autoRenew: false,
    reportCredits: 0,
    unlockedReports: [],
    provider: "free",
    subscriberEmail: null,
    expiresAt: null,
    issuedAt: new Date().toISOString(),
  };
}

function signPayload(payloadB64: string): string {
  const { subscriptionSecret } = getServerEnv();
  return crypto
    .createHmac("sha256", subscriptionSecret)
    .update(payloadB64)
    .digest("base64url");
}

export function encodeSubscriptionToken(session: SubscriptionSession): string {
  const payloadB64 = Buffer.from(JSON.stringify(session), "utf-8").toString("base64url");
  const signature = signPayload(payloadB64);
  return `${payloadB64}.${signature}`;
}

export function verifySubscriptionToken(token: string | undefined | null): SubscriptionSession {
  if (!token || !token.includes(".")) {
    return createDefaultFreeSession();
  }

  const [payloadB64, providedSig] = token.split(".");
  if (!payloadB64 || !providedSig) {
    return createDefaultFreeSession();
  }

  const expectedSig = signPayload(payloadB64);
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return createDefaultFreeSession();
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf-8")
    ) as SubscriptionSession;

    if (parsed.plan !== "pro" && parsed.plan !== "single_report") {
      return createDefaultFreeSession();
    }

    if (parsed.expiresAt && new Date(parsed.expiresAt).getTime() < Date.now()) {
      return {
        ...parsed,
        plan: "free",
        status: "expired",
      };
    }

    return {
      ...parsed,
      reportCredits: typeof parsed.reportCredits === "number" ? parsed.reportCredits : 0,
      unlockedReports: Array.isArray(parsed.unlockedReports) ? parsed.unlockedReports : [],
    };
  } catch {
    return createDefaultFreeSession();
  }
}

/**
 * Devuelve true únicamente para suscriptores Pro activos (Abono Mensual o Anual) con acceso al Agente IA.
 */
export function isActiveProSession(session: SubscriptionSession): boolean {
  if (session.plan !== "pro" || session.status !== "active") return false;
  if (session.expiresAt && new Date(session.expiresAt).getTime() < Date.now()) return false;
  return true;
}

/**
 * Devuelve el tier efectivo activo ('pro' | 'single_report' | 'free').
 */
export function getActivePlanTier(session: SubscriptionSession): PlanTier {
  if (session.status !== "active") return "free";
  if (session.expiresAt && new Date(session.expiresAt).getTime() < Date.now()) {
    return "free";
  }
  if (session.plan === "pro") return "pro";
  if (session.plan === "single_report") return "single_report";
  return "free";
}
