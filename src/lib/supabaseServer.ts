import { getServerEnv } from "@/config/env";
import { createClient, SupabaseClient, User } from "@supabase/supabase-js";
import { NextRequest } from "next/server";

export function extractBearerToken(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization") ?? "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 10 ? token : null;
}

/**
 * Crea un cliente Supabase con el JWT del usuario autenticado para que TODAS las lecturas
 * y escrituras respeten las políticas RLS (`auth.uid() = user_id`).
 */
export async function getAuthenticatedSupabaseUser(
  request: NextRequest
): Promise<{ user: User; client: SupabaseClient } | null> {
  const { supabaseUrl, supabasePublishableKey } = getServerEnv();
  if (!supabaseUrl || !supabasePublishableKey) return null;

  const token = extractBearerToken(request);
  if (!token) return null;

  const client = createClient(supabaseUrl, supabasePublishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });

  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) {
    return null;
  }

  return { user: data.user, client };
}

/**
 * Cliente administrativo EXCLUSIVO de servidor (`service_role`).
 * Nunca exponer al navegador. Usar solo para webhooks de pago y actualizaciones
 * controladas de `user_subscriptions`.
 */
export function getSupabaseAdminClient(): SupabaseClient | null {
  const { supabaseUrl, supabaseServiceRoleKey } = getServerEnv();
  if (!supabaseUrl || !supabaseServiceRoleKey) return null;

  return createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
