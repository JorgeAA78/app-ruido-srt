import { NOISE_CONSTANTS, NOISE_LIMITS_TABLE, NoiseLimitRow } from "@/data/noiseLimitsTable";
import {
  CalculationCriterion,
  MeasurementPoint,
  NoiseProtocol,
  PeriodEvaluation,
  PointEvaluation,
} from "@/features/protocol/types";

export interface TableLookupResult {
  belowThreshold80: boolean;
  exceedsTableMax: boolean;
  maxAllowedHours: number | null;
  matchedTableDba: number | null;
  matchedTableLabel: string;
  hasSourceControlDelta: boolean;
}

/**
 * Busca el tiempo máximo permitido (T) en horas para un nivel sonoro en dBA.
 *
 * Criterio por defecto (`tabla_guia_srt`):
 * Sigue exactamente los ejemplos prácticos de la Guía Práctica N° 2 SRT (págs. 6-8):
 * - Exposiciones < 80 dBA no se incluyen en el cómputo de dosis/fracciones.
 * - Si el nivel cae entre dos filas de la tabla (ej. 87 dBA -> 88 dBA = 4 h; 90 dBA -> 91 dBA = 2 h),
 *   se toma el escalón superior más conservador de la tabla.
 * - Si supera 139 dBA, excede el máximo tabulado (no permitido).
 *
 * Criterio alternativo (`formula_3db`):
 * T = 8 / 2^((L - 85) / 3) para L >= 80 dBA (tasa de intercambio 3 dB, criterio 85 dBA / 8 h).
 */
export function lookupMaxPermittedDuration(
  dba: number,
  criterion: CalculationCriterion = "tabla_guia_srt"
): TableLookupResult {
  if (!Number.isFinite(dba)) {
    return {
      belowThreshold80: false,
      exceedsTableMax: false,
      maxAllowedHours: null,
      matchedTableDba: null,
      matchedTableLabel: "-",
      hasSourceControlDelta: false,
    };
  }

  if (dba < NOISE_CONSTANTS.COMPUTATION_THRESHOLD_DBA) {
    return {
      belowThreshold80: true,
      exceedsTableMax: false,
      maxAllowedHours: null,
      matchedTableDba: null,
      matchedTableLabel: "< 80 dBA (no computa)",
      hasSourceControlDelta: false,
    };
  }

  if (dba > 139) {
    return {
      belowThreshold80: false,
      exceedsTableMax: true,
      maxAllowedHours: 0,
      matchedTableDba: 139,
      matchedTableLabel: "> 139 dBA (excede tabla)",
      hasSourceControlDelta: true,
    };
  }

  const matchedRow: NoiseLimitRow =
    NOISE_LIMITS_TABLE.find((row) => row.dba >= dba) ??
    NOISE_LIMITS_TABLE[NOISE_LIMITS_TABLE.length - 1];

  if (criterion === "formula_3db") {
    const exactHours =
      NOISE_CONSTANTS.CRITERION_HOURS /
      Math.pow(2, (dba - NOISE_CONSTANTS.CRITERION_LEVEL_DBA) / NOISE_CONSTANTS.EXCHANGE_RATE_DB);
    return {
      belowThreshold80: false,
      exceedsTableMax: false,
      maxAllowedHours: exactHours,
      matchedTableDba: matchedRow.dba,
      matchedTableLabel: formatHoursReadable(exactHours) + " (fórmula 3 dB)",
      hasSourceControlDelta: matchedRow.sourceControlOnlyDelta,
    };
  }

  return {
    belowThreshold80: false,
    exceedsTableMax: false,
    maxAllowedHours: matchedRow.maxHours,
    matchedTableDba: matchedRow.dba,
    matchedTableLabel: `${matchedRow.durationDisplay} (${matchedRow.dba} dBA)`,
    hasSourceControlDelta: matchedRow.sourceControlOnlyDelta,
  };
}

export function formatHoursReadable(hours: number): string {
  if (!Number.isFinite(hours) || hours < 0) return "-";
  if (hours >= 1) {
    return `${roundNumber(hours, 2)} h`;
  }
  const minutes = hours * 60;
  if (minutes >= 1) {
    return `${roundNumber(minutes, 2)} min`;
  }
  const seconds = hours * 3600;
  return `${roundNumber(seconds, 2)} seg`;
}

export function roundNumber(value: number, decimals = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Proyección de dosis medida por dosímetro a la jornada total
 * Fuente: Guía Práctica N° 2 SRT, págs. 4 y 5.
 */
export function calculateProjectedDose(params: {
  mode: "jornada_completa" | "proporcion_tiempo" | "por_ciclos";
  measuredDosePercent: number | null;
  measurementDurationHours: number | null;
  totalExposureHours: number | null;
  cyclesCount: number | null;
}): { projectedPercent: number | null; formulaText: string } {
  const {
    mode,
    measuredDosePercent,
    measurementDurationHours,
    totalExposureHours,
    cyclesCount,
  } = params;

  if (measuredDosePercent === null || !Number.isFinite(measuredDosePercent) || measuredDosePercent < 0) {
    return { projectedPercent: null, formulaText: "" };
  }

  if (mode === "jornada_completa") {
    return {
      projectedPercent: roundNumber(measuredDosePercent, 2),
      formulaText: `Dosis jornada completa = ${roundNumber(measuredDosePercent, 2)}%`,
    };
  }

  if (mode === "proporcion_tiempo") {
    if (
      measurementDurationHours !== null &&
      totalExposureHours !== null &&
      measurementDurationHours > 0 &&
      totalExposureHours > 0
    ) {
      const projected = (measuredDosePercent * totalExposureHours) / measurementDurationHours;
      return {
        projectedPercent: roundNumber(projected, 2),
        formulaText: `(${roundNumber(measuredDosePercent, 2)}% × ${roundNumber(totalExposureHours, 2)} h) / ${roundNumber(measurementDurationHours, 2)} h = ${roundNumber(projected, 2)}%`,
      };
    }
    return { projectedPercent: null, formulaText: "" };
  }

  if (mode === "por_ciclos") {
    if (cyclesCount !== null && cyclesCount > 0) {
      const projected = measuredDosePercent * cyclesCount;
      return {
        projectedPercent: roundNumber(projected, 2),
        formulaText: `${roundNumber(measuredDosePercent, 2)}% × ${roundNumber(cyclesCount, 2)} ciclos = ${roundNumber(projected, 2)}%`,
      };
    }
    return { projectedPercent: null, formulaText: "" };
  }

  return { projectedPercent: null, formulaText: "" };
}

/**
 * Verificación de exposición a ruidos estables (Guía Práctica N° 2 SRT, pág. 6).
 * Se admite que el ruido es estable si el margen total de los niveles medidos
 * con ponderación temporal S (lenta) se sitúa en un intervalo <= 5 dB.
 */
export function evaluateStableNoise(readings: number[]): {
  valid: boolean;
  isStable: boolean;
  min: number | null;
  max: number | null;
  rangeDb: number | null;
  arithmeticMeanDba: number | null;
} {
  const clean = readings.filter((v) => Number.isFinite(v));
  if (clean.length < 2) {
    return {
      valid: false,
      isStable: false,
      min: clean[0] ?? null,
      max: clean[0] ?? null,
      rangeDb: null,
      arithmeticMeanDba: clean[0] ?? null,
    };
  }
  const min = Math.min(...clean);
  const max = Math.max(...clean);
  const rangeDb = roundNumber(max - min, 2);
  const mean = clean.reduce((acc, n) => acc + n, 0) / clean.length;
  return {
    valid: true,
    isStable: rangeDb <= NOISE_CONSTANTS.STABLE_NOISE_MAX_RANGE_DB,
    min: roundNumber(min, 2),
    max: roundNumber(max, 2),
    rangeDb,
    arithmeticMeanDba: roundNumber(mean, 2),
  };
}

/**
 * Evaluación integral de una fila/punto de medición de la Grilla 1 (campos 23 a 33).
 */
export function evaluateMeasurementPoint(
  point: MeasurementPoint,
  criterion: CalculationCriterion = "tabla_guia_srt"
): PointEvaluation {
  const warnings: string[] = [];
  const reasons: string[] = [];

  // Regla Instructivo punto 25: puesto móvil debe medirse mediante dosimetría
  if (point.workstationType === "puesto_movil" && point.measurementMethod !== "dosimetria") {
    warnings.push(
      "Instructivo (25): Para analizar un puesto móvil se debe realizar la medición al trabajador mediante una dosimetría."
    );
  }

  // 1) Evaluación de Nivel Pico Ponderado C (campo 29)
  let peakComplies: boolean | null = null;
  if (point.lcPeakDbc !== null && Number.isFinite(point.lcPeakDbc)) {
    peakComplies = point.lcPeakDbc <= NOISE_CONSTANTS.MAX_PEAK_DBC;
    if (!peakComplies) {
      reasons.push(
        `Nivel pico LCpico (${point.lcPeakDbc} dBC) supera el límite absoluto de ${NOISE_CONSTANTS.MAX_PEAK_DBC} dBC.`
      );
    }
  } else if (
    point.noiseCharacteristic === "impulso_impacto" ||
    point.noiseCharacteristic === "continuo_e_impulso" ||
    point.noiseCharacteristic === "intermitente_e_impulso"
  ) {
    warnings.push(
      "Instructivo (29): Se indicó ruido de impulso o impacto; completar el nivel pico LCpico en dBC con detector de pico."
    );
  }

  // 2) Evaluación según método de medición
  let continuousComplies: boolean | null = null;
  let dosimetryComplies: boolean | null = null;
  let maxAllowedHours: number | null = null;
  let matchedTableDba: number | null = null;
  let matchedTableLabel = "-";
  let fractionSum: number | null = null;
  let fractionFormulaText = "";
  const periodEvaluations: PeriodEvaluation[] = [];
  let projectedDosePercent: number | null = null;
  let doseProjectionFormulaText = "";

  if (point.measurementMethod === "laeq_unico") {
    if (
      point.laeqDba !== null &&
      Number.isFinite(point.laeqDba) &&
      point.exposureHoursTe !== null &&
      Number.isFinite(point.exposureHoursTe) &&
      point.exposureHoursTe > 0
    ) {
      const lookup = lookupMaxPermittedDuration(point.laeqDba, criterion);
      maxAllowedHours = lookup.maxAllowedHours;
      matchedTableDba = lookup.matchedTableDba;
      matchedTableLabel = lookup.matchedTableLabel;

      if (lookup.belowThreshold80) {
        continuousComplies = true;
        reasons.push(
          `LAeq,Te = ${point.laeqDba} dBA (< 80 dBA): por debajo del umbral de cómputo de exposición.`
        );
      } else if (lookup.exceedsTableMax || lookup.maxAllowedHours === null || lookup.maxAllowedHours <= 0) {
        continuousComplies = false;
        reasons.push(
          `LAeq,Te = ${point.laeqDba} dBA excede el máximo de la tabla de valores límite (139 dBA).`
        );
      } else {
        continuousComplies = point.exposureHoursTe <= lookup.maxAllowedHours;
        const ratio = roundNumber(point.exposureHoursTe / lookup.maxAllowedHours, 3);
        if (!continuousComplies) {
          reasons.push(
            `Exposición de ${point.exposureHoursTe} h a ${point.laeqDba} dBA supera el máximo permitido de ${lookup.matchedTableLabel} (relación C/T = ${ratio}).`
          );
        } else {
          reasons.push(
            `Exposición de ${point.exposureHoursTe} h a ${point.laeqDba} dBA dentro del máximo permitido de ${lookup.matchedTableLabel}.`
          );
        }
      }

      if (lookup.hasSourceControlDelta) {
        warnings.push(
          "Nota Δ (Tabla Valores Límite): Nivel limitado por la fuente de ruido, no por control administrativo."
        );
      }
      if (point.laeqDba > NOISE_CONSTANTS.HIGH_NOISE_DOSIMETER_RECOMMENDATION_DBA) {
        warnings.push(
          "Nota Δ (Tabla Valores Límite): Para sonidos por encima de 120 dB se recomienda utilizar un dosímetro o medidor integrador."
        );
      }
    }
  } else if (point.measurementMethod === "suma_fracciones") {
    if (!point.stableAtLeast3s) {
      warnings.push(
        "Instructivo (31): La suma de fracciones solo debe completarse para sonidos con niveles estables de por lo menos 3 segundos."
      );
    }

    let runningSum = 0;
    let hasExceededMaxTable = false;
    let hasValidPeriod = false;
    const formulaParts: string[] = [];

    for (const p of point.periods) {
      if (
        !Number.isFinite(p.exposureDuration) ||
        p.exposureDuration <= 0 ||
        !Number.isFinite(p.laeqDba)
      ) {
        continue;
      }
      hasValidPeriod = true;
      const exposureHours = p.durationUnit === "minutos" ? p.exposureDuration / 60 : p.exposureDuration;
      const lookup = lookupMaxPermittedDuration(p.laeqDba, criterion);

      let fraction: number | null = 0;
      let formulaPiece = "";

      if (lookup.belowThreshold80) {
        fraction = 0;
        formulaPiece = `0 (<80 dBA)`;
      } else if (lookup.exceedsTableMax || lookup.maxAllowedHours === null || lookup.maxAllowedHours <= 0) {
        hasExceededMaxTable = true;
        fraction = null;
        formulaPiece = `${roundNumber(exposureHours, 2)}h / 0 (excede 139 dBA)`;
      } else {
        fraction = exposureHours / lookup.maxAllowedHours;
        runningSum += fraction;
        formulaPiece = `${roundNumber(exposureHours, 2)}/${roundNumber(lookup.maxAllowedHours, 4)}`;
      }

      if (lookup.hasSourceControlDelta) {
        warnings.push(
          `Período "${p.label || p.laeqDba + " dBA"}": Nota Δ (limitado por fuente de ruido, no por control administrativo).`
        );
      }

      periodEvaluations.push({
        periodId: p.id,
        label: p.label,
        exposureHours: roundNumber(exposureHours, 4),
        laeqDba: p.laeqDba,
        belowThreshold80: lookup.belowThreshold80,
        maxAllowedHours: lookup.maxAllowedHours !== null ? roundNumber(lookup.maxAllowedHours, 6) : null,
        matchedTableDba: lookup.matchedTableDba,
        matchedTableLabel: lookup.matchedTableLabel,
        fraction: fraction !== null ? roundNumber(fraction, 4) : null,
        formulaPiece,
        exceedsTableMax: lookup.exceedsTableMax,
        hasSourceControlDelta: lookup.hasSourceControlDelta,
      });

      if (!lookup.belowThreshold80) {
        formulaParts.push(formulaPiece);
      }
    }

    if (hasValidPeriod) {
      if (hasExceededMaxTable) {
        fractionSum = null;
        continuousComplies = false;
        fractionFormulaText = formulaParts.join(" + ") + " → EXCEDE TABLA";
        reasons.push("Uno o más períodos superan 139 dBA (excede valores límite).");
      } else {
        fractionSum = roundNumber(runningSum, 3);
        continuousComplies = fractionSum <= NOISE_CONSTANTS.MAX_FRACTION_SUM;
        fractionFormulaText =
          formulaParts.length > 0
            ? `${formulaParts.join(" + ")} = ${fractionSum}`
            : `0 (todos los períodos < 80 dBA)`;
        if (continuousComplies) {
          reasons.push(`Suma de fracciones = ${fractionSum} ≤ 1 (cumple).`);
        } else {
          reasons.push(`Suma de fracciones = ${fractionSum} > 1 (supera el límite diario permitido).`);
        }
      }
    }
  } else if (point.measurementMethod === "dosimetria") {
    const doseResult = calculateProjectedDose({
      mode: point.dosimetry.projectionMode,
      measuredDosePercent: point.dosimetry.measuredDosePercent,
      measurementDurationHours: point.dosimetry.measurementDurationHours,
      totalExposureHours: point.dosimetry.totalExposureHours ?? point.exposureHoursTe,
      cyclesCount: point.dosimetry.cyclesCount,
    });
    projectedDosePercent = doseResult.projectedPercent;
    doseProjectionFormulaText = doseResult.formulaText;

    if (projectedDosePercent !== null) {
      dosimetryComplies = projectedDosePercent <= NOISE_CONSTANTS.MAX_DOSE_PERCENT;
      if (dosimetryComplies) {
        reasons.push(`Dosis diaria de exposición = ${projectedDosePercent}% ≤ 100% (cumple).`);
      } else {
        reasons.push(
          `Dosis diaria de exposición = ${projectedDosePercent}% > 100% (supera la dosis máxima permitida).`
        );
      }
    }
  }

  // 3) Decisión combinada campo (33): SI / NO / PENDIENTE
  const checks = [peakComplies, continuousComplies, dosimetryComplies].filter(
    (c): c is boolean => c !== null
  );

  let complies: "SI" | "NO" | "PENDIENTE" = "PENDIENTE";
  if (checks.length > 0) {
    complies = checks.every(Boolean) ? "SI" : "NO";
  }

  return {
    complies,
    peakComplies,
    continuousComplies,
    dosimetryComplies,
    maxAllowedHours: maxAllowedHours !== null ? roundNumber(maxAllowedHours, 4) : null,
    matchedTableDba,
    matchedTableLabel,
    fractionSum,
    fractionFormulaText,
    periodEvaluations,
    projectedDosePercent,
    doseProjectionFormulaText,
    warnings,
    reasons,
  };
}

/**
 * Crea un protocolo en blanco listo para completar.
 */
export function createEmptyProtocol(): NoiseProtocol {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: `prot-${Date.now()}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    criterion: "tabla_guia_srt",
    establishment: {
      razonSocial: "",
      direccion: "",
      localidad: "",
      provincia: "",
      codigoPostal: "",
      cuit: "",
    },
    context: {
      instrumentBrandModelSerial: "",
      instrumentClass: "Clase 2",
      hasPeakDetector: true,
      hasFilterAAndSlow: true,
      calibrationCertificateDate: "",
      measurementDate: today,
      measurementEndDate: "",
      startTime: "08:00",
      endTime: "16:00",
      workShiftsDescription: "Lunes a viernes de 08:00 a 16:00 hs (jornada laboral de 8 horas)",
      normalWorkingConditions: "",
      measurementWorkingConditions: "Condiciones normales y habituales de operación.",
      hasCalibrationCertificateAttached: false,
      hasFloorPlanAttached: false,
    },
    measurements: [createEmptyMeasurementPoint(1)],
    additionalInfo: "",
    conclusions: "",
    recommendations: "",
    professional: {
      fullName: "",
      registrationNumber: "",
      title: "",
    },
    attachments: [],
  };
}

export function createEmptyMeasurementPoint(index: number): MeasurementPoint {
  return {
    id: `pt-${Date.now()}-${index}`,
    pointNumber: String(index),
    sector: "",
    workstation: "",
    workstationType: "puesto",
    exposureHoursTe: 8,
    integrationTime: "15 min",
    noiseCharacteristic: "continuo",
    measurementMethod: "laeq_unico",
    lcPeakDbc: null,
    laeqDba: null,
    stableAtLeast3s: true,
    periods: [
      {
        id: `per-${Date.now()}-1`,
        label: "Período 1",
        exposureDuration: 2,
        durationUnit: "horas",
        laeqDba: 85,
        integrationTime: "15 min",
      },
      {
        id: `per-${Date.now()}-2`,
        label: "Período 2",
        exposureDuration: 6,
        durationUnit: "horas",
        laeqDba: 82,
        integrationTime: "15 min",
      },
    ],
    dosimetry: {
      projectionMode: "jornada_completa",
      measuredDosePercent: null,
      measurementDurationHours: 4,
      totalExposureHours: 8,
      cyclesCount: 4,
    },
    notes: "",
  };
}

/**
 * Protocolo de demostración con los ejemplos exactos de la Guía Práctica N° 2 SRT
 * (págs. 6, 7 y 8) + un ejemplo de dosimetría proyectada y un puesto conforme.
 */
export function createGuideExampleProtocol(): NoiseProtocol {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: `prot-ejemplo-guia-${Date.now()}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    criterion: "tabla_guia_srt",
    establishment: {
      razonSocial: "METALÚRGICA EJEMPLO GUÍA SRT S.A.",
      direccion: "Av. Industrial 1450",
      localidad: "San Martín",
      provincia: "Buenos Aires",
      codigoPostal: "1650",
      cuit: "30-71234567-9",
    },
    context: {
      instrumentBrandModelSerial:
        "Decibelímetro Integrador Marca Ejemplo Mod. SLM-2000 N° Serie 8512-004 (Clase 2 IRAM 4074 / IEC 804, con detector de pico) y Dosímetro Mod. DOS-300 N° Serie 295-019",
      instrumentClass: "Clase 2",
      hasPeakDetector: true,
      hasFilterAAndSlow: true,
      calibrationCertificateDate: today,
      measurementDate: today,
      measurementEndDate: "",
      startTime: "08:00",
      endTime: "13:30",
      workShiftsDescription: "Turno único de 08:00 a 16:00 hs (jornada laboral habitual de 8 horas)",
      normalWorkingConditions:
        "Operación simultánea de tornos paralelos, sector de corte y prensado mecánico, compresor de aire en sala contigua y desplazamiento de autoelevador en logística.",
      measurementWorkingConditions:
        "Idénticas a las condiciones normales y habituales de operación descriptas en el punto (13). Se utilizó guardavientos y se verificó calibración previa.",
      hasCalibrationCertificateAttached: true,
      hasFloorPlanAttached: true,
    },
    measurements: [
      {
        id: "pt-ejemplo-1",
        pointNumber: "1",
        sector: "Mecanizado (Ejemplo 1 Guía Práctica N° 2)",
        workstation: "Operario de torno y rebabado (4 períodos diarios)",
        workstationType: "puesto",
        exposureHoursTe: 8,
        integrationTime: "Ciclos típicos (15 min/tarea)",
        noiseCharacteristic: "intermitente",
        measurementMethod: "suma_fracciones",
        lcPeakDbc: 118,
        laeqDba: null,
        stableAtLeast3s: true,
        periods: [
          { id: "p1", label: "Período 1 (60 min)", exposureDuration: 60, durationUnit: "minutos", laeqDba: 88, integrationTime: "15 min" },
          { id: "p2", label: "Período 2 (60 min)", exposureDuration: 60, durationUnit: "minutos", laeqDba: 91, integrationTime: "15 min" },
          { id: "p3", label: "Período 3 (240 min)", exposureDuration: 240, durationUnit: "minutos", laeqDba: 82, integrationTime: "30 min" },
          { id: "p4", label: "Período 4 (120 min)", exposureDuration: 120, durationUnit: "minutos", laeqDba: 87, integrationTime: "20 min" },
        ],
        dosimetry: {
          projectionMode: "jornada_completa",
          measuredDosePercent: null,
          measurementDurationHours: null,
          totalExposureHours: null,
          cyclesCount: null,
        },
        notes: "Ejemplo textual Guía Práctica N° 2 SRT págs. 6-7: 1/4 + 1/2 + 4/16 + 2/4 = 1,50 > 1 (NO CUMPLE).",
      },
      {
        id: "pt-ejemplo-2",
        pointNumber: "2",
        sector: "Prensado (Ejemplo 2 Guía Práctica N° 2)",
        workstation: "Puesto tipo Prensa Excéntrica",
        workstationType: "puesto_tipo",
        exposureHoursTe: 8,
        integrationTime: "30 min",
        noiseCharacteristic: "continuo",
        measurementMethod: "laeq_unico",
        lcPeakDbc: 126,
        laeqDba: 90,
        stableAtLeast3s: true,
        periods: [],
        dosimetry: {
          projectionMode: "jornada_completa",
          measuredDosePercent: null,
          measurementDurationHours: null,
          totalExposureHours: null,
          cyclesCount: null,
        },
        notes: "Ejemplo textual Guía Práctica N° 2 SRT págs. 7-8: 90 dBA ingresa a fila 91 dBA (máx. 2 h) vs 8 h expuestas (NO CUMPLE).",
      },
      {
        id: "pt-ejemplo-3",
        pointNumber: "3",
        sector: "Logística y Expedición",
        workstation: "Operador móvil de depósitos (Dosimetría)",
        workstationType: "puesto_movil",
        exposureHoursTe: 8,
        integrationTime: "4 horas (proyectado a 8 h)",
        noiseCharacteristic: "intermitente",
        measurementMethod: "dosimetria",
        lcPeakDbc: 112,
        laeqDba: null,
        stableAtLeast3s: true,
        periods: [],
        dosimetry: {
          projectionMode: "proporcion_tiempo",
          measuredDosePercent: 38,
          measurementDurationHours: 4,
          totalExposureHours: 8,
          cyclesCount: null,
        },
        notes: "Dosímetro configurado en tasa de intercambio 3 dB y criterio 85 dBA / 8 h. Proyección: (38% × 8 h) / 4 h = 76% ≤ 100%.",
      },
      {
        id: "pt-ejemplo-4",
        pointNumber: "4",
        sector: "Administración Técnica",
        workstation: "Oficina de Control de Calidad",
        workstationType: "puesto",
        exposureHoursTe: 8,
        integrationTime: "15 min",
        noiseCharacteristic: "continuo",
        measurementMethod: "laeq_unico",
        lcPeakDbc: null,
        laeqDba: 74,
        stableAtLeast3s: true,
        periods: [],
        dosimetry: {
          projectionMode: "jornada_completa",
          measuredDosePercent: null,
          measurementDurationHours: null,
          totalExposureHours: null,
          cyclesCount: null,
        },
        notes: "Nivel por debajo de 80 dBA. Cumple con los valores de exposición diaria permitidos.",
      },
    ],
    additionalInfo:
      "Mediciones realizadas conforme a Resolución S.R.T. N° 85/12, Anexo V de la Resolución MTEySS 295/03 y Guía Práctica N° 2 de la S.R.T. Se adjuntan cálculos detallados de la suma de fracciones del Punto 1.",
    conclusions:
      "Los puntos de medición N° 1 (Mecanizado, suma de fracciones = 1,50 > 1) y N° 2 (Prensado, LAeq,Te = 90 dBA durante 8 horas cuando el máximo permitido para el escalón de 91 dBA es de 2 horas) NO CUMPLEN con los valores de exposición diaria permitidos.\nLos puntos N° 3 (Logística, dosimetría proyectada = 76% ≤ 100%) y N° 4 (Control de Calidad, 74 dBA) CUMPLEN con los límites vigentes. En ningún puesto se superó el nivel pico de 140 dBC.",
    recommendations:
      "1. Control en la fuente (prioritario): instalar amortiguadores en las prensas y motores, colocar silenciadores en válvulas neumáticas y compresor, y aplicar plan de mantenimiento y lubricación periódica.\n2. Barreras acústicas: evaluar cerramiento o barrera acústica con forrado interno fonoabsorbente sin contacto con la maquinaria en sector Prensado.\n3. En el trabajador (medida transitoria mientras se ejecutan mejoras de ingeniería): proveer protectores auditivos de copa (orejeras) de uso obligatorio con capacitación en uso y mantenimiento, evaluar rotación para no superar 4 horas de exposición diaria e implementar programa de conservación de la audición con audiometrías periódicas.",
    professional: {
      fullName: "Lic. en Higiene y Seguridad (Ejemplo)",
      registrationNumber: "Mat. Prof. N° 0000",
      title: "Responsable de Higiene y Seguridad en el Trabajo",
    },
    attachments: [],
  };
}
