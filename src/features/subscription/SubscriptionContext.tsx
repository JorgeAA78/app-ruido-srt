"use client";

import {
  BillingOption,
  getEntitlements,
  PlanEntitlements,
  PlanTier,
} from "@/config/plans";
import { useAuth } from "@/features/auth/AuthContext";
import type { SubscriberDetails } from "@/services/subscriptionService";
import {
  SubscriptionSession,
  UnlockedReportRecord,
} from "@/utils/subscriptionToken";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

interface SubscriptionContextValue {
  loading: boolean;
  planTier: PlanTier;
  isPro: boolean; // True solo en Abono Mensual / Anual (acceso completo + Agente IA)
  reportCredits: number;
  unlockedReports: UnlockedReportRecord[];
  session: SubscriptionSession | null;
  entitlements: PlanEntitlements;
  paymentGatewayConfigured: boolean;
  demoUpgradeEnabled: boolean;
  pricingOpen: boolean;
  blockedFeatureReason: string | null;
  isReportUnlockedForCuit: (cuit: string) => boolean;
  unlockReportForCuit: (params: {
    protocolId: string;
    cuit: string;
    razonSocial: string;
  }) => Promise<{ ok: boolean; error?: string; requiresUpgrade?: boolean }>;
  openPricingModal: (reason?: string) => void;
  closePricingModal: () => void;
  refreshSubscription: () => Promise<void>;
  startUpgrade: (
    billingOption: BillingOption,
    subscriber?: SubscriberDetails
  ) => Promise<{ ok: boolean; error?: string }>;
  cancelAutoRenew: () => Promise<{ ok: boolean; error?: string; expiresAt?: string | null }>;
  syncPreapproval: (
    preapprovalId: string
  ) => Promise<{ ok: boolean; activated?: boolean; error?: string }>;
  downgradeToFree: () => Promise<void>;
}

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null);

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const { accessToken, getAuthHeaders } = useAuth();

  const [loading, setLoading] = useState(true);
  const [planTier, setPlanTier] = useState<PlanTier>("free");
  const [isPro, setIsPro] = useState(false);
  const [session, setSession] = useState<SubscriptionSession | null>(null);
  const [entitlements, setEntitlements] = useState<PlanEntitlements>(
    getEntitlements("free")
  );
  const [paymentGatewayConfigured, setPaymentGatewayConfigured] = useState(false);
  const [demoUpgradeEnabled, setDemoUpgradeEnabled] = useState(true);
  const [pricingOpen, setPricingOpen] = useState(false);
  const [blockedFeatureReason, setBlockedFeatureReason] = useState<string | null>(null);

  const refreshSubscription = useCallback(async () => {
    try {
      const res = await fetch("/api/subscription", {
        cache: "no-store",
        headers: {
          ...getAuthHeaders(),
        },
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        session: SubscriptionSession;
        planTier: PlanTier;
        isPro: boolean;
        entitlements: PlanEntitlements;
        paymentGatewayConfigured: boolean;
        demoUpgradeEnabled: boolean;
      };
      setSession(data.session);
      setPlanTier(data.planTier ?? (data.isPro ? "pro" : "free"));
      setIsPro(data.isPro);
      setEntitlements(data.entitlements);
      setPaymentGatewayConfigured(data.paymentGatewayConfigured);
      setDemoUpgradeEnabled(data.demoUpgradeEnabled);
    } catch {
      // En modo offline se conserva el último estado conocido
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  useEffect(() => {
    void refreshSubscription();
  }, [refreshSubscription, accessToken]);

  const openPricingModal = useCallback((reason?: string) => {
    setBlockedFeatureReason(reason ?? null);
    setPricingOpen(true);
  }, []);

  const closePricingModal = useCallback(() => {
    setPricingOpen(false);
    setBlockedFeatureReason(null);
  }, []);

  const startUpgrade = useCallback(
    async (billingOption: BillingOption, subscriber?: SubscriberDetails) => {
      try {
        const res = await fetch("/api/subscription", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
          },
          body: JSON.stringify({
            action: "checkout",
            billingCycle: billingOption,
            email: subscriber?.email,
            subscriber,
          }),
        });
        const data = (await res.json()) as {
          mode?: "mercadopago" | "demo_activated";
          checkoutUrl?: string;
          session?: SubscriptionSession;
          planTier?: PlanTier;
          isPro?: boolean;
          entitlements?: PlanEntitlements;
          error?: string;
        };

        if (!res.ok) {
          return { ok: false, error: data.error || "No se pudo procesar la suscripción." };
        }

        if (data.mode === "mercadopago" && data.checkoutUrl) {
          window.location.href = data.checkoutUrl;
          return { ok: true };
        }

        if (data.session && data.entitlements) {
          setSession(data.session);
          setPlanTier(data.planTier ?? (data.isPro ? "pro" : "free"));
          setIsPro(Boolean(data.isPro));
          setEntitlements(data.entitlements);
          setPricingOpen(false);
          setBlockedFeatureReason(null);
          return { ok: true };
        }

        await refreshSubscription();
        return { ok: true };
      } catch {
        return {
          ok: false,
          error: "Sin conexión con el servidor de suscripciones.",
        };
      }
    },
    [getAuthHeaders, refreshSubscription]
  );

  const cancelAutoRenew = useCallback(async () => {
    try {
      const res = await fetch("/api/subscription", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ action: "cancel_auto_renew" }),
      });
      const data = (await res.json()) as {
        cancelled?: boolean;
        expiresAt?: string | null;
        session?: SubscriptionSession;
        planTier?: PlanTier;
        isPro?: boolean;
        entitlements?: PlanEntitlements;
        error?: string;
      };
      if (!res.ok) {
        return {
          ok: false,
          error: data.error || "No se pudo cancelar la renovación automática.",
        };
      }
      if (data.session && data.entitlements) {
        setSession(data.session);
        setPlanTier(data.planTier ?? (data.isPro ? "pro" : "free"));
        setIsPro(Boolean(data.isPro));
        setEntitlements(data.entitlements);
      } else {
        await refreshSubscription();
      }
      return { ok: true, expiresAt: data.expiresAt ?? null };
    } catch {
      return {
        ok: false,
        error: "Sin conexión con el servidor para cancelar la renovación automática.",
      };
    }
  }, [getAuthHeaders, refreshSubscription]);

  const syncPreapproval = useCallback(
    async (preapprovalId: string) => {
      try {
        const res = await fetch("/api/subscription", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
          },
          body: JSON.stringify({
            action: "sync_preapproval",
            preapprovalId,
          }),
        });
        const data = (await res.json()) as {
          activated?: boolean;
          session?: SubscriptionSession;
          planTier?: PlanTier;
          isPro?: boolean;
          entitlements?: PlanEntitlements;
          error?: string;
        };
        if (!res.ok) {
          return { ok: false, error: data.error };
        }
        if (data.session && data.entitlements) {
          setSession(data.session);
          setPlanTier(data.planTier ?? (data.isPro ? "pro" : "free"));
          setIsPro(Boolean(data.isPro));
          setEntitlements(data.entitlements);
        } else {
          await refreshSubscription();
        }
        return { ok: true, activated: Boolean(data.activated) };
      } catch {
        return { ok: false, error: "Error verificando la suscripción." };
      }
    },
    [getAuthHeaders, refreshSubscription]
  );

  const downgradeToFree = useCallback(async () => {
    try {
      const res = await fetch("/api/subscription", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ action: "downgrade_free" }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          session: SubscriptionSession;
          planTier: PlanTier;
          isPro: boolean;
          entitlements: PlanEntitlements;
        };
        setSession(data.session);
        setPlanTier(data.planTier ?? "free");
        setIsPro(data.isPro);
        setEntitlements(data.entitlements);
      }
    } catch {
      // Silencioso
    }
  }, [getAuthHeaders]);

  const reportCredits = session?.reportCredits ?? 0;
  const unlockedReports = session?.unlockedReports ?? [];

  const isReportUnlockedForCuit = useCallback(
    (cuit: string): boolean => {
      if (isPro) return true;
      const norm = cuit.replace(/\D/g, "");
      if (norm.length !== 11) return false;
      return unlockedReports.some((r) => r.cuitNormalized === norm);
    },
    [isPro, unlockedReports]
  );

  const unlockReportForCuit = useCallback(
    async (params: { protocolId: string; cuit: string; razonSocial: string }) => {
      try {
        const res = await fetch("/api/reports/unlock", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...getAuthHeaders(),
          },
          body: JSON.stringify(params),
        });
        const data = (await res.json()) as {
          unlocked?: boolean;
          remainingCredits?: number;
          unlockedReports?: UnlockedReportRecord[];
          error?: string;
          requiresUpgrade?: boolean;
        };
        if (!res.ok) {
          return {
            ok: false,
            error: data.error || "No se pudo desbloquear el informe.",
            requiresUpgrade: Boolean(data.requiresUpgrade),
          };
        }
        setSession((prev) =>
          prev
            ? {
                ...prev,
                reportCredits:
                  typeof data.remainingCredits === "number"
                    ? data.remainingCredits
                    : prev.reportCredits,
                unlockedReports: Array.isArray(data.unlockedReports)
                  ? data.unlockedReports
                  : prev.unlockedReports,
              }
            : prev
        );
        return { ok: true };
      } catch {
        return {
          ok: false,
          error: "Sin conexión con el servidor para verificar el crédito del informe.",
        };
      }
    },
    [getAuthHeaders]
  );

  return (
    <SubscriptionContext.Provider
      value={{
        loading,
        planTier,
        isPro,
        reportCredits,
        unlockedReports,
        session,
        entitlements,
        paymentGatewayConfigured,
        demoUpgradeEnabled,
        pricingOpen,
        blockedFeatureReason,
        isReportUnlockedForCuit,
        unlockReportForCuit,
        openPricingModal,
        closePricingModal,
        refreshSubscription,
        startUpgrade,
        cancelAutoRenew,
        syncPreapproval,
        downgradeToFree,
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) {
    throw new Error("useSubscription debe utilizarse dentro de SubscriptionProvider");
  }
  return ctx;
}
