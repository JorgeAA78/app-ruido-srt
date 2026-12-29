import { INSTRUCTIVO_FIELDS } from "@/data/instructivoFields";
import { NoiseProtocol } from "@/features/protocol/types";
import { evaluateMeasurementPoint, roundNumber } from "@/services/noiseCalculations";
import {
  formatDateAr,
  formatNoiseCharacteristic,
  formatWorkstationType,
} from "@/utils/formatters";
import * as XLSX from "xlsx";

/**
 * Exporta el protocolo completo a un libro Excel (.xlsx) con la estructura oficial
 * de la Resolución S.R.T. N° 85/12:
 * - Hoja 1: DATOS
 * - Hoja 2: GRILLA 1
 * - Hoja 3: GRILLA 2
 * - Hoja 4: MEMORIA CALCULOS (adjunto exigido por punto 31 cuando hay suma de fracciones)
 * - Hoja 5: INSTRUCTIVO
 */
export function exportProtocolToExcel(protocol: NoiseProtocol): void {
  const wb = XLSX.utils.book_new();

  // =========================================================================
  // HOJA 1: DATOS (Hoja 1/3)
  // =========================================================================
  const fechaMedicionStr = protocol.context.measurementEndDate
    ? `${formatDateAr(protocol.context.measurementDate)} al ${formatDateAr(protocol.context.measurementEndDate)}`
    : formatDateAr(protocol.context.measurementDate);

  const datosRows: (string | number)[][] = [
    ["ANEXO"],
    ["PROTOCOLO DE MEDICIÓN DE RUIDO EN EL AMBIENTE LABORAL"],
    [],
    ["Datos del establecimiento"],
    [`(1) Razón Social: ${protocol.establishment.razonSocial}`],
    [`(2) Dirección: ${protocol.establishment.direccion}`],
    [`(3) Localidad: ${protocol.establishment.localidad}`],
    [`(4) Provincia: ${protocol.establishment.provincia}`],
    [`(5) C.P.: ${protocol.establishment.codigoPostal}`, "", `(6) C.U.I.T.: ${protocol.establishment.cuit}`],
    [],
    ["Datos para la medición"],
    [`(7) Marca, modelo y número de serie del instrumento utilizado: ${protocol.context.instrumentBrandModelSerial} (${protocol.context.instrumentClass})`],
    [`(8) Fecha del certificado de calibración del instrumento utilizado en la medición: ${formatDateAr(protocol.context.calibrationCertificateDate)}`],
    [
      `(9) Fecha de la medición: ${fechaMedicionStr}`,
      "",
      `(10) Hora de inicio: ${protocol.context.startTime}`,
      "",
      `(11) Hora finalización: ${protocol.context.endTime}`,
    ],
    [`(12) Horarios/turnos habituales de trabajo: ${protocol.context.workShiftsDescription}`],
    [`(13) Describa las condiciones normales y/o habituales de trabajo: ${protocol.context.normalWorkingConditions}`],
    [`(14) Describa las condiciones de trabajo al momento de la medición: ${protocol.context.measurementWorkingConditions}`],
    [],
    ["Documentación que se adjuntará a la medición"],
    [`(15) Certificado de calibración: ${protocol.context.hasCalibrationCertificateAttached ? "SI (Adjunto)" : "Pendiente"}`],
    [`(16) Plano o croquis: ${protocol.context.hasFloorPlanAttached ? "SI (Adjunto)" : "Pendiente"}`],
    [],
    ["", "", "", "", "", "Hoja 1/3"],
    [
      "",
      "",
      "",
      `Profesional interviniente: ${protocol.professional.fullName} — ${protocol.professional.registrationNumber}`,
    ],
  ];

  const wsDatos = XLSX.utils.aoa_to_sheet(datosRows);
  wsDatos["!cols"] = [
    { wch: 32 },
    { wch: 16 },
    { wch: 24 },
    { wch: 18 },
    { wch: 24 },
    { wch: 14 },
  ];
  XLSX.utils.book_append_sheet(wb, wsDatos, "DATOS");

  // =========================================================================
  // HOJA 2: GRILLA 1 (Hoja 2/3)
  // =========================================================================
  const grilla1Rows: (string | number)[][] = [
    ["ANEXO"],
    ["PROTOCOLO DE MEDICIÓN DE RUIDO EN EL AMBIENTE LABORAL"],
    [
      `(17) Razón social: ${protocol.establishment.razonSocial}`,
      "",
      "",
      "",
      "",
      "",
      `(18) C.U.I.T.: ${protocol.establishment.cuit}`,
    ],
    [
      `(19) Dirección: ${protocol.establishment.direccion}`,
      "",
      "",
      `(20) Localidad: ${protocol.establishment.localidad}`,
      "",
      `(21) C.P.: ${protocol.establishment.codigoPostal}`,
      `(22) Provincia: ${protocol.establishment.provincia}`,
    ],
    [],
    ["DATOS DE LA MEDICIÓN"],
    [
      "(23) Punto de medición",
      "(24) Sector",
      "(25) Puesto / Puesto tipo / Puesto móvil",
      "(26) Tiempo de exposición del trabajador (Te, en horas)",
      "(27) Tiempo de integración (tiempo de medición)",
      "(28) Características generales del ruido",
      "(29) RUIDO DE IMPULSO O IMPACTO - LC pico (dBC)",
      "(30) SONIDO CONTINUO/INTERMITENTE - LAeq,Te (dBA)",
      "(31) Resultado de la suma de las fracciones",
      "(32) Dosis (en porcentaje %)",
      "(33) ¿Cumple con los valores de exposición diaria permitidos? (SI / NO)",
    ],
  ];

  const memoriaRows: (string | number)[][] = [
    ["MEMORIA DE CÁLCULOS — ADJUNTO PROTOCOLO RES. S.R.T. N° 85/12 (PUNTO 31 / DOSIMETRÍA)"],
    [`Establecimiento: ${protocol.establishment.razonSocial} | C.U.I.T.: ${protocol.establishment.cuit}`],
    [
      `Criterio aplicado: ${
        protocol.criterion === "tabla_guia_srt"
          ? "Tabla Valores Límite Guía Práctica N° 2 SRT (escalón conservador)"
          : "Fórmula continua tasa de intercambio 3 dB (85 dBA / 8 h)"
      }`,
    ],
    [],
    [
      "Punto",
      "Sector / Puesto",
      "Período / Método",
      "Tiempo Exposición (C en h)",
      "Nivel Medido (LAeq dBA)",
      "Fila Tabla / T máx (h)",
      "Fracción C/T o Dosis",
      "Resultado Final",
    ],
  ];

  for (const pt of protocol.measurements) {
    const evalRes = evaluateMeasurementPoint(pt, protocol.criterion);
    const puestoLabel = `${pt.workstation} (${formatWorkstationType(pt.workstationType)})`;

    if (pt.measurementMethod === "suma_fracciones" && evalRes.periodEvaluations.length > 0) {
      evalRes.periodEvaluations.forEach((pe, idx) => {
        const periodSource = pt.periods.find((p) => p.id === pe.periodId);
        grilla1Rows.push([
          idx === 0 ? pt.pointNumber : "",
          idx === 0 ? pt.sector : "",
          idx === 0 ? `${puestoLabel} — ${pe.label}` : pe.label,
          roundNumber(pe.exposureHours, 2),
          periodSource?.integrationTime || pt.integrationTime,
          idx === 0 ? formatNoiseCharacteristic(pt.noiseCharacteristic) : "",
          idx === 0 && pt.lcPeakDbc !== null ? pt.lcPeakDbc : "",
          pe.laeqDba,
          idx === 0 && evalRes.fractionSum !== null ? evalRes.fractionSum : "",
          "",
          idx === 0 ? evalRes.complies : "",
        ]);

        memoriaRows.push([
          pt.pointNumber,
          `${pt.sector} / ${pt.workstation}`,
          pe.label,
          roundNumber(pe.exposureHours, 4),
          pe.laeqDba,
          pe.matchedTableLabel,
          pe.formulaPiece,
          idx === 0 ? `${evalRes.fractionFormulaText} (${evalRes.complies})` : "",
        ]);
      });
    } else {
      grilla1Rows.push([
        pt.pointNumber,
        pt.sector,
        puestoLabel,
        pt.exposureHoursTe ?? "",
        pt.integrationTime,
        formatNoiseCharacteristic(pt.noiseCharacteristic),
        pt.lcPeakDbc ?? "",
        pt.measurementMethod === "laeq_unico" && pt.laeqDba !== null ? pt.laeqDba : "",
        "",
        pt.measurementMethod === "dosimetria" && evalRes.projectedDosePercent !== null
          ? `${evalRes.projectedDosePercent}%`
          : "",
        evalRes.complies,
      ]);

      memoriaRows.push([
        pt.pointNumber,
        `${pt.sector} / ${pt.workstation}`,
        pt.measurementMethod === "dosimetria" ? "Dosimetría" : "Nivel único LAeq,Te",
        pt.exposureHoursTe ?? "",
        pt.laeqDba ?? "",
        evalRes.matchedTableLabel,
        evalRes.doseProjectionFormulaText || evalRes.reasons.join(" | "),
        evalRes.complies,
      ]);
    }
  }

  grilla1Rows.push([]);
  grilla1Rows.push([`(34) Información adicional: ${protocol.additionalInfo}`]);
  grilla1Rows.push([]);
  grilla1Rows.push(["", "", "", "", "", "", "", "", "", "", "Hoja 2/3"]);
  grilla1Rows.push([
    "",
    "",
    "",
    "",
    "",
    `Firma, aclaración y registro: ${protocol.professional.fullName} — ${protocol.professional.registrationNumber}`,
  ]);

  const wsGrilla1 = XLSX.utils.aoa_to_sheet(grilla1Rows);
  wsGrilla1["!cols"] = [
    { wch: 10 },
    { wch: 22 },
    { wch: 28 },
    { wch: 14 },
    { wch: 18 },
    { wch: 22 },
    { wch: 14 },
    { wch: 14 },
    { wch: 15 },
    { wch: 14 },
    { wch: 12 },
  ];
  XLSX.utils.book_append_sheet(wb, wsGrilla1, "GRILLA 1");

  // =========================================================================
  // HOJA 3: GRILLA 2 (Hoja 3/3)
  // =========================================================================
  const grilla2Rows: (string | number)[][] = [
    ["ANEXO"],
    ["PROTOCOLO DE MEDICIÓN DE RUIDO EN EL AMBIENTE LABORAL"],
    [
      `(35) Razón social: ${protocol.establishment.razonSocial}`,
      "",
      `(36) C.U.I.T.: ${protocol.establishment.cuit}`,
    ],
    [
      `(37) Dirección: ${protocol.establishment.direccion}`,
      `(38) Localidad: ${protocol.establishment.localidad}`,
      `(39) C.P.: ${protocol.establishment.codigoPostal} | (40) Provincia: ${protocol.establishment.provincia}`,
    ],
    [],
    ["Análisis de los Datos y Mejoras a Realizar"],
    [
      "(41) Conclusiones",
      "(42) Recomendaciones para adecuar el nivel de ruido a la legislación vigente",
    ],
    [protocol.conclusions, protocol.recommendations],
    [],
    ["", "Hoja 3/3"],
    [
      "",
      `Firma, aclaración y registro: ${protocol.professional.fullName} — ${protocol.professional.registrationNumber}`,
    ],
  ];

  const wsGrilla2 = XLSX.utils.aoa_to_sheet(grilla2Rows);
  wsGrilla2["!cols"] = [{ wch: 52 }, { wch: 62 }, { wch: 30 }];
  XLSX.utils.book_append_sheet(wb, wsGrilla2, "GRILLA 2");

  // =========================================================================
  // HOJA 4: MEMORIA CALCULOS
  // =========================================================================
  const wsMemoria = XLSX.utils.aoa_to_sheet(memoriaRows);
  wsMemoria["!cols"] = [
    { wch: 10 },
    { wch: 28 },
    { wch: 22 },
    { wch: 16 },
    { wch: 14 },
    { wch: 22 },
    { wch: 26 },
    { wch: 36 },
  ];
  XLSX.utils.book_append_sheet(wb, wsMemoria, "MEMORIA CALCULOS");

  // =========================================================================
  // HOJA 5: INSTRUCTIVO
  // =========================================================================
  const instructivoRows: (string | number)[][] = [
    ["ANEXO"],
    ["INSTRUCTIVO PARA COMPLETAR EL PROTOCOLO DE MEDICIÓN DE RUIDO EN EL AMBIENTE LABORAL"],
    [],
    ["Punto", "Hoja", "Campo", "Instrucción Oficial (Res. S.R.T. N° 85/12)"],
    ...INSTRUCTIVO_FIELDS.map((f) => [f.number, f.sheet, f.label, f.instruction]),
  ];
  const wsInstructivo = XLSX.utils.aoa_to_sheet(instructivoRows);
  wsInstructivo["!cols"] = [{ wch: 8 }, { wch: 20 }, { wch: 32 }, { wch: 90 }];
  XLSX.utils.book_append_sheet(wb, wsInstructivo, "INSTRUCTIVO");

  const safeName = (protocol.establishment.razonSocial || "Protocolo_Ruido")
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .slice(0, 40);
  const dateSuffix = protocol.context.measurementDate || new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Protocolo_Ruido_SRT85-12_${safeName}_${dateSuffix}.xlsx`);
}
