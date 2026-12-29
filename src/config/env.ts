function normalizeSupabaseOrigin(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    return new URL(trimmed).origin;
  } catch {
    return trimmed;
  }
}

export const publicEnv = {
  supabaseUrl: normalizeSupabaseOrigin(process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""),
  supabasePublishableKey:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
};

export function getServerEnv() {
  const mercadoPagoToken = process.env.MERCADO_PAGO_ACCESS_TOKEN ?? "";
  return {
    geminiApiKey: process.env.GEMINI_API_KEY ?? "",
    geminiModel: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
    supabaseUrl: normalizeSupabaseOrigin(process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""),
    supabasePublishableKey:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
    supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
    subscriptionSecret:
      process.env.SUBSCRIPTION_SECRET || "dev-app-ruido-srt8512-change-in-production",
    mercadoPagoAccessToken: mercadoPagoToken,
    mercadoPagoWebhookSecret: process.env.MERCADO_PAGO_WEBHOOK_SECRET ?? "",
    resendApiKey: process.env.RESEND_API_KEY ?? "",
    resendFromEmail:
      process.env.RESEND_FROM_EMAIL ||
      "App Ruido Laboral <onboarding@resend.dev>",
    adminNotificationEmail:
      process.env.ADMIN_NOTIFICATION_EMAIL || "info@precisohys.com",
    // En producción NUNCA se habilita el modo demo de forma implícita
    allowDemoUpgrade:
      process.env.NODE_ENV === "production"
        ? process.env.ALLOW_DEMO_UPGRADE === "true" && !mercadoPagoToken
        : process.env.ALLOW_DEMO_UPGRADE === "true" || !mercadoPagoToken,
    appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  };
}

export function isSupabaseConfigured(): boolean {
  return Boolean(publicEnv.supabaseUrl && publicEnv.supabasePublishableKey);
}
