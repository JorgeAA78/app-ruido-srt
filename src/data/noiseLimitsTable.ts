export interface NoiseLimitRow {
  dba: number;
  durationDisplay: string;
  unit: "Horas" | "Minutos" | "Segundos";
  valueInUnit: number;
  maxHours: number;
  sourceControlOnlyDelta: boolean; // Marcado con Δ en la tabla oficial
}

/**
 * Tabla "Valores límite para el ruido"
 * Fuente: Guía Práctica N° 2 - Gerencia de Prevención - SRT (Págs. 5, 7 y 8)
 * Referencia normativa: Anexo V, Resolución MTEySS 295/03.
 */
export const NOISE_LIMITS_TABLE: NoiseLimitRow[] = [
  { dba: 80, durationDisplay: "24 horas", unit: "Horas", valueInUnit: 24, maxHours: 24, sourceControlOnlyDelta: false },
  { dba: 82, durationDisplay: "16 horas", unit: "Horas", valueInUnit: 16, maxHours: 16, sourceControlOnlyDelta: false },
  { dba: 85, durationDisplay: "8 horas", unit: "Horas", valueInUnit: 8, maxHours: 8, sourceControlOnlyDelta: false },
  { dba: 88, durationDisplay: "4 horas", unit: "Horas", valueInUnit: 4, maxHours: 4, sourceControlOnlyDelta: false },
  { dba: 91, durationDisplay: "2 horas", unit: "Horas", valueInUnit: 2, maxHours: 2, sourceControlOnlyDelta: false },
  { dba: 94, durationDisplay: "1 hora", unit: "Horas", valueInUnit: 1, maxHours: 1, sourceControlOnlyDelta: false },
  { dba: 97, durationDisplay: "30 min", unit: "Minutos", valueInUnit: 30, maxHours: 30 / 60, sourceControlOnlyDelta: false },
  { dba: 100, durationDisplay: "15 min", unit: "Minutos", valueInUnit: 15, maxHours: 15 / 60, sourceControlOnlyDelta: false },
  { dba: 103, durationDisplay: "7,50 min Δ", unit: "Minutos", valueInUnit: 7.5, maxHours: 7.5 / 60, sourceControlOnlyDelta: true },
  { dba: 106, durationDisplay: "3,75 min Δ", unit: "Minutos", valueInUnit: 3.75, maxHours: 3.75 / 60, sourceControlOnlyDelta: true },
  { dba: 109, durationDisplay: "1,88 min Δ", unit: "Minutos", valueInUnit: 1.88, maxHours: 1.88 / 60, sourceControlOnlyDelta: true },
  { dba: 112, durationDisplay: "0,94 min Δ", unit: "Minutos", valueInUnit: 0.94, maxHours: 0.94 / 60, sourceControlOnlyDelta: true },
  { dba: 115, durationDisplay: "28,12 seg Δ", unit: "Segundos", valueInUnit: 28.12, maxHours: 28.12 / 3600, sourceControlOnlyDelta: true },
  { dba: 118, durationDisplay: "14,06 seg Δ", unit: "Segundos", valueInUnit: 14.06, maxHours: 14.06 / 3600, sourceControlOnlyDelta: true },
  { dba: 121, durationDisplay: "7,03 seg Δ", unit: "Segundos", valueInUnit: 7.03, maxHours: 7.03 / 3600, sourceControlOnlyDelta: true },
  { dba: 124, durationDisplay: "3,52 seg Δ", unit: "Segundos", valueInUnit: 3.52, maxHours: 3.52 / 3600, sourceControlOnlyDelta: true },
  { dba: 127, durationDisplay: "1,76 seg Δ", unit: "Segundos", valueInUnit: 1.76, maxHours: 1.76 / 3600, sourceControlOnlyDelta: true },
  { dba: 130, durationDisplay: "0,88 seg Δ", unit: "Segundos", valueInUnit: 0.88, maxHours: 0.88 / 3600, sourceControlOnlyDelta: true },
  { dba: 133, durationDisplay: "0,44 seg Δ", unit: "Segundos", valueInUnit: 0.44, maxHours: 0.44 / 3600, sourceControlOnlyDelta: true },
  { dba: 136, durationDisplay: "0,22 seg Δ", unit: "Segundos", valueInUnit: 0.22, maxHours: 0.22 / 3600, sourceControlOnlyDelta: true },
  { dba: 139, durationDisplay: "0,11 seg Δ", unit: "Segundos", valueInUnit: 0.11, maxHours: 0.11 / 3600, sourceControlOnlyDelta: true },
];

export const NOISE_CONSTANTS = {
  /** Umbral a partir del cual se computan las exposiciones en los cálculos (Guía Práctica N° 2, pág. 6) */
  COMPUTATION_THRESHOLD_DBA: 80,
  /** Nivel criterio para jornada laboral de 8 horas (Res. 85/12 pto. 32 / Guía Práctica N° 2 pág. 4) */
  CRITERION_LEVEL_DBA: 85,
  /** Jornada de referencia en horas */
  CRITERION_HOURS: 8,
  /** Índice de conversión / tasa de intercambio en dB */
  EXCHANGE_RATE_DB: 3,
  /** Límite absoluto de nivel pico ponderado C para ruido continuo, intermitente o de impacto */
  MAX_PEAK_DBC: 140,
  /** Margen máximo de fluctuación en ponderación temporal S (lenta) para admitir ruido estable */
  STABLE_NOISE_MAX_RANGE_DB: 5,
  /** Validez en meses del protocolo según Art. 2° Res. S.R.T. N° 85/12 */
  PROTOCOL_VALIDITY_MONTHS: 12,
  /** Límite de dosis diaria permitida (%) */
  MAX_DOSE_PERCENT: 100,
  /** Límite de suma de fracciones permitida */
  MAX_FRACTION_SUM: 1,
  /** Nivel a partir del cual la tabla recomienda usar dosímetro o medidor integrador */
  HIGH_NOISE_DOSIMETER_RECOMMENDATION_DBA: 120,
} as const;

export const TABLE_FOOTNOTES = {
  peakNote:
    "° No ha de haber exposiciones a ruido continuo, intermitente o de impacto por encima de un nivel pico C ponderado de 140 dB.",
  measurementNote:
    "* El nivel de presión acústica en decibeles (o decibelios) se mide con un sonómetro, usando el filtro de ponderación frecuencial A y respuesta lenta.",
  deltaNote:
    "Δ Limitado por la fuente de ruido, no por control administrativo. También se recomienda utilizar un dosímetro o medidor de integración de nivel sonoro para sonidos por encima de 120 decibeles.",
} as const;
