import { NOISE_CONSTANTS } from "@/data/noiseLimitsTable";
import { NoiseCharacteristic, WorkstationType } from "@/features/protocol/types";

export function formatCuit(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 10) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
  return `${digits.slice(0, 2)}-${digits.slice(2, 10)}-${digits.slice(10)}`;
}

export function isValidCuitFormat(cuit: string): boolean {
  const digits = cuit.replace(/\D/g, "");
  return digits.length === 11;
}

/**
 * Calcula la fecha de vencimiento del protocolo (validez de 12 meses según Art. 2° Res. S.R.T. N° 85/12).
 */
export function computeProtocolValidity(measurementDate: string): {
  validUntilIso: string;
  validUntilDisplay: string;
  daysRemaining: number;
  isExpired: boolean;
  isExpiringSoon: boolean;
} | null {
  if (!measurementDate) return null;
  const parts = measurementDate.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;

  const [year, month, day] = parts;
  const start = new Date(year, month - 1, day);
  const end = new Date(year, month - 1 + NOISE_CONSTANTS.PROTOCOL_VALIDITY_MONTHS, day);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffMs = end.getTime() - today.getTime();
  const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  const validUntilIso = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, "0")}-${String(
    end.getDate()
  ).padStart(2, "0")}`;

  const validUntilDisplay = `${String(end.getDate()).padStart(2, "0")}/${String(
    end.getMonth() + 1
  ).padStart(2, "0")}/${end.getFullYear()}`;

  return {
    validUntilIso,
    validUntilDisplay,
    daysRemaining,
    isExpired: daysRemaining < 0,
    isExpiringSoon: daysRemaining >= 0 && daysRemaining <= 45,
  };
}

export function formatDateAr(isoDate: string): string {
  if (!isoDate) return "";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatNoiseCharacteristic(value: NoiseCharacteristic): string {
  switch (value) {
    case "continuo":
      return "Continuo";
    case "intermitente":
      return "Intermitente";
    case "impulso_impacto":
      return "De impulso o de impacto";
    case "continuo_e_impulso":
      return "Continuo / De impulso o de impacto";
    case "intermitente_e_impulso":
      return "Intermitente / De impulso o de impacto";
  }
}

export function formatWorkstationType(value: WorkstationType): string {
  switch (value) {
    case "puesto":
      return "Puesto";
    case "puesto_tipo":
      return "Puesto tipo";
    case "puesto_movil":
      return "Puesto móvil";
  }
}
