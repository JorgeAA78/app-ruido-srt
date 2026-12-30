export type PlanTier = "free" | "single_report" | "pro";
export type BillingOption = "single_report" | "monthly" | "annual";

export interface PlanEntitlements {
  tier: PlanTier;
  maxPointsPerProtocol: number | null; // null = ilimitado
  maxSavedProtocols: number | null; // null = ilimitado
  aiAgentAccess: boolean; // Exclusivo Abono Mensual y Anual (pro)
  excelExport: boolean;
  autoDraftConclusions: boolean;
  attachmentsUpload: boolean;
  pdfCleanExport: boolean; // Sin marca de agua precisohys
  cloudSync: boolean;
}

export const PLAN_ENTITLEMENTS: Record<PlanTier, PlanEntitlements> = {
  free: {
    tier: "free",
    maxPointsPerProtocol: 5,
    maxSavedProtocols: 1,
    aiAgentAccess: false,
    excelExport: false,
    autoDraftConclusions: false,
    attachmentsUpload: false,
    pdfCleanExport: false,
    cloudSync: false,
  },
  single_report: {
    tier: "single_report",
    maxPointsPerProtocol: null,
    maxSavedProtocols: 3,
    aiAgentAccess: false, // La IA permanece exclusiva para suscriptores mensuales/anuales
    excelExport: true,
    autoDraftConclusions: true,
    attachmentsUpload: true,
    pdfCleanExport: true,
    cloudSync: true,
  },
  pro: {
    tier: "pro",
    maxPointsPerProtocol: null,
    maxSavedProtocols: null,
    aiAgentAccess: true,
    excelExport: true,
    autoDraftConclusions: true,
    attachmentsUpload: true,
    pdfCleanExport: true,
    cloudSync: true,
  },
};

export const MEMBERSHIP_PRICES_ARS: Record<BillingOption, number> = {
  single_report: 10000,
  monthly: 20000,
  annual: 200000,
};

export const MEMBERSHIP_LABELS: Record<BillingOption, string> = {
  single_report: "Por 1 Informe (Pago único)",
  monthly: "Abono Mensual Pro",
  annual: "Abono Anual Pro",
};

export interface MembershipCardInfo {
  id: "free" | BillingOption;
  tier: PlanTier;
  billingOption: BillingOption | null;
  name: string;
  badge: string;
  tagline: string;
  priceArs: number;
  periodLabel: string;
  featured?: boolean;
  features: Array<{ text: string; included: boolean; highlight?: boolean }>;
}

export const MEMBERSHIP_CARDS: MembershipCardInfo[] = [
  {
    id: "free",
    tier: "free",
    billingOption: null,
    name: "Gratuito",
    badge: "Gratis para siempre",
    tagline: "Cálculo normativo esencial en campo, incluso sin conexión.",
    priceArs: 0,
    periodLabel: "",
    features: [
      { text: "Protocolo Res. S.R.T. N° 85/12 (hasta 5 puntos y 1 expediente)", included: true },
      { text: "Cálculo completo: Tabla 295/03, Fracciones, Dosimetría y 140 dBC", included: true },
      { text: "PDF oficial de 3 hojas con marca de agua precisohys", included: true },
      { text: "Instalación PWA (celular, tablet y PC) con uso offline", included: true },
      { text: "PDF sin marca de agua + Excel oficial (.xlsx 5 hojas)", included: false },
      { text: "Agente de IA Normativo Estricto (exclusivo abonos)", included: false },
    ],
  },
  {
    id: "single_report",
    tier: "single_report",
    billingOption: "single_report",
    name: "Por 1 Informe",
    badge: "Pago único",
    tagline: "Ideal para un relevamiento puntual sin suscripción mensual.",
    priceArs: MEMBERSHIP_PRICES_ARS.single_report,
    periodLabel: "pago único",
    features: [
      { text: "PDF Oficial limpio SIN marca de agua + Memoria de Cálculos", included: true, highlight: true },
      { text: "Exportación a Excel oficial (.xlsx) de 5 hojas", included: true, highlight: true },
      { text: "Puntos de medición ilimitados para tu informe", included: true },
      { text: "Adjuntos de Calibración/Plano + Borrador de Conclusiones", included: true },
      { text: "Sincronización segura en la nube", included: true },
      { text: "Agente de IA Normativo Estricto (exclusivo abono Mensual/Anual)", included: false },
    ],
  },
  {
    id: "monthly",
    tier: "pro",
    billingOption: "monthly",
    name: "Abono Mensual",
    badge: "Débito automático · IA incluida",
    tagline: "Renovación automática mensual con Mercado Pago. Cancelás cuando quieras.",
    priceArs: MEMBERSHIP_PRICES_ARS.monthly,
    periodLabel: "/ mes",
    featured: true,
    features: [
      {
        text: "Agente de IA Normativo Estricto ilimitado (solo Res. 85/12 y Guía N° 2)",
        included: true,
        highlight: true,
      },
      { text: "Ayuda contextual con IA en los 42 campos del protocolo", included: true, highlight: true },
      { text: "Informes, puntos y expedientes guardados ilimitados", included: true },
      { text: "PDF Oficial limpio sin marca de agua + Excel (.xlsx 5 hojas)", included: true },
      { text: "Débito automático mensual · Baja en 1 clic sin permanencia", included: true },
    ],
  },
  {
    id: "annual",
    tier: "pro",
    billingOption: "annual",
    name: "Abono Anual",
    badge: "2 meses gratis · Ahorrás $40.000",
    tagline: "Todo el Abono Mensual Pro durante 12 meses al mejor valor.",
    priceArs: MEMBERSHIP_PRICES_ARS.annual,
    periodLabel: "/ año",
    features: [
      {
        text: "Agente de IA Normativo Estricto ilimitado todo el año",
        included: true,
        highlight: true,
      },
      { text: "Ayuda contextual con IA en los 42 campos del protocolo", included: true, highlight: true },
      { text: "Informes, puntos y expedientes ilimitados por 365 días", included: true },
      { text: "PDF Oficial limpio sin marca de agua + Excel (.xlsx 5 hojas)", included: true },
      { text: "Adjuntos, borrador automático y guardado en la nube", included: true },
    ],
  },
];

export function getEntitlements(tier: PlanTier): PlanEntitlements {
  return PLAN_ENTITLEMENTS[tier];
}

export function getPriceForBillingOption(option: BillingOption): number {
  return MEMBERSHIP_PRICES_ARS[option];
}

export function getTierForBillingOption(option: BillingOption): PlanTier {
  return option === "single_report" ? "single_report" : "pro";
}
