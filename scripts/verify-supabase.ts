import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal(): Record<string, string> {
  const file = path.join(process.cwd(), ".env.local");
  const out: Record<string, string> = {};
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq > 0) {
      out[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
    }
  }
  return out;
}

async function main() {
  const env = loadEnvLocal();
  const url = new URL(env.NEXT_PUBLIC_SUPABASE_URL).origin;
  const pubKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const srvKey = env.SUPABASE_SERVICE_ROLE_KEY;

  assert.ok(url && pubKey && srvKey, "Faltan variables de Supabase en .env.local");

  console.log("=== Verificación de Conexión Real con Supabase y RLS ===");

  const tables = [
    "user_profiles",
    "noise_protocols",
    "user_subscriptions",
    "payment_events",
    "unlocked_reports",
  ];

  // 1) Cliente público sin autenticar: debe devolver 0 filas O permiso denegado (42501)
  const anon = createClient(url, pubKey, { auth: { persistSession: false } });
  for (const table of tables) {
    const res = await anon.from(table).select("*").limit(1);
    const blockedByGrant = res.error?.code === "42501";
    const blockedByRls = res.error === null && (res.data?.length ?? 0) === 0;
    assert.ok(
      blockedByGrant || blockedByRls,
      `Acceso anónimo inesperado en ${table}: ${JSON.stringify(res.error)}`
    );
  }
  console.log("✔ Seguridad anónima verificada (0 datos expuestos en las 5 tablas)");

  // 2) Cliente administrativo servidor: confirma que las 5 tablas existen y están accesibles
  const admin = createClient(url, srvKey, { auth: { persistSession: false } });
  for (const table of tables) {
    const { count, error } = await admin
      .from(table)
      .select("*", { count: "exact", head: true });
    assert.equal(error, null, `Tabla ${table} no accesible con service_role: ${error?.message}`);
    console.log(`✔ Tabla public.${table} verificada correctamente (filas actuales: ${count ?? 0})`);
  }

  console.log("\n✅ CONEXIÓN SUPABASE + TABLAS + SEGURIDAD VERIFICADOS CON ÉXITO.");
}

main().catch((err) => {
  console.error("❌ Error verificando Supabase:", err);
  process.exit(1);
});
