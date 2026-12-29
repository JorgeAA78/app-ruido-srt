import { NoiseProtocol } from "@/features/protocol/types";
import { evaluateMeasurementPoint } from "@/services/noiseCalculations";
import { SupabaseClient } from "@supabase/supabase-js";
import fs from "fs/promises";
import path from "path";

const BACKUPS_FILE = path.join(process.cwd(), "backups", "protocols.json");

export interface ProtocolSummary {
  id: string;
  razonSocial: string;
  cuit: string;
  measurementDate: string;
  updatedAt: string;
  totalPoints: number;
  nonCompliantPoints: number;
  overallComplies: boolean;
}

export function summarizeProtocol(protocol: NoiseProtocol): ProtocolSummary {
  let nonCompliantPoints = 0;
  for (const pt of protocol.measurements) {
    const res = evaluateMeasurementPoint(pt, protocol.criterion);
    if (res.complies === "NO") {
      nonCompliantPoints += 1;
    }
  }
  return {
    id: protocol.id,
    razonSocial: protocol.establishment.razonSocial || "Sin Razón Social",
    cuit: protocol.establishment.cuit || "-",
    measurementDate: protocol.context.measurementDate,
    updatedAt: protocol.updatedAt,
    totalPoints: protocol.measurements.length,
    nonCompliantPoints,
    overallComplies: nonCompliantPoints === 0,
  };
}

// ============================================================================
// RESPALDO LOCAL (para usuarios invitados / modo sin login)
// ============================================================================
async function readLocalStore(): Promise<NoiseProtocol[]> {
  try {
    const raw = await fs.readFile(BACKUPS_FILE, "utf-8");
    const parsed = JSON.parse(raw) as NoiseProtocol[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeLocalStore(protocols: NoiseProtocol[]): Promise<void> {
  await fs.mkdir(path.dirname(BACKUPS_FILE), { recursive: true });
  await fs.writeFile(BACKUPS_FILE, JSON.stringify(protocols, null, 2), "utf-8");
}

export async function listStoredProtocols(): Promise<NoiseProtocol[]> {
  const list = await readLocalStore();
  return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveStoredProtocol(protocol: NoiseProtocol): Promise<NoiseProtocol> {
  const list = await readLocalStore();
  const updated: NoiseProtocol = {
    ...protocol,
    updatedAt: new Date().toISOString(),
  };
  const idx = list.findIndex((p) => p.id === updated.id);
  if (idx >= 0) {
    list[idx] = updated;
  } else {
    list.unshift(updated);
  }
  await writeLocalStore(list);
  return updated;
}

export async function deleteStoredProtocol(id: string): Promise<boolean> {
  const list = await readLocalStore();
  const filtered = list.filter((p) => p.id !== id);
  if (filtered.length === list.length) return false;
  await writeLocalStore(filtered);
  return true;
}

// ============================================================================
// PERSISTENCIA EN LA NUBE CON SUPABASE (bajo RLS del usuario autenticado)
// ============================================================================
function normalizeDateOrFallback(isoDate: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  return new Date().toISOString().slice(0, 10);
}

function normalizeOptionalDate(isoDate: string): string | null {
  if (/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  return null;
}

export async function listSupabaseProtocols(
  client: SupabaseClient
): Promise<NoiseProtocol[]> {
  const { data, error } = await client
    .from("noise_protocols")
    .select("payload, updated_at")
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(`Supabase list protocols error: ${error.message}`);
  }

  return (data ?? [])
    .map((row) => row.payload as NoiseProtocol)
    .filter((p) => Boolean(p && p.id));
}

export async function saveSupabaseProtocol(
  client: SupabaseClient,
  userId: string,
  protocol: NoiseProtocol
): Promise<NoiseProtocol> {
  const updated: NoiseProtocol = {
    ...protocol,
    updatedAt: new Date().toISOString(),
  };
  const summary = summarizeProtocol(updated);

  const row = {
    user_id: userId,
    client_protocol_id: updated.id,
    criterion: updated.criterion,
    razon_social: updated.establishment.razonSocial || "Sin Razón Social",
    cuit: updated.establishment.cuit || "",
    direccion: updated.establishment.direccion || "",
    localidad: updated.establishment.localidad || "",
    provincia: updated.establishment.provincia || "",
    codigo_postal: updated.establishment.codigoPostal || "",
    measurement_date: normalizeDateOrFallback(updated.context.measurementDate),
    instrument_info: updated.context.instrumentBrandModelSerial || "",
    calibration_date: normalizeOptionalDate(updated.context.calibrationCertificateDate),
    payload: updated,
    total_points: summary.totalPoints,
    non_compliant_points: summary.nonCompliantPoints,
    overall_complies: summary.overallComplies,
  };

  const { error } = await client
    .from("noise_protocols")
    .upsert(row, { onConflict: "client_protocol_id" });

  if (error) {
    throw new Error(`Supabase save protocol error: ${error.message}`);
  }

  return updated;
}

export async function deleteSupabaseProtocol(
  client: SupabaseClient,
  protocolId: string
): Promise<boolean> {
  const { error } = await client
    .from("noise_protocols")
    .delete()
    .eq("client_protocol_id", protocolId);

  if (error) {
    throw new Error(`Supabase delete protocol error: ${error.message}`);
  }
  return true;
}
