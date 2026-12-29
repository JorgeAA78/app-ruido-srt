import { isSupabaseConfigured, publicEnv } from "@/config/env";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

let browserClient: SupabaseClient | null = null;

/**
 * Cliente Supabase para navegador usando únicamente la publishable key pública.
 * Nunca utiliza service_role en el cliente.
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!browserClient) {
    browserClient = createClient(
      publicEnv.supabaseUrl,
      publicEnv.supabasePublishableKey
    );
  }
  return browserClient;
}
