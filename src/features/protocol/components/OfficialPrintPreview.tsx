"use client";

import {
  ExportFormat,
  ExportVerifyModal,
} from "@/features/protocol/components/ExportVerifyModal";
import { NoiseProtocol } from "@/features/protocol/types";
import { useSubscription } from "@/features/subscription/SubscriptionContext";
import { exportProtocolToExcel } from "@/services/excelExport";
import { evaluateMeasurementPoint, roundNumber } from "@/services/noiseCalculations";
import {
  formatDateAr,
  formatNoiseCharacteristic,
  formatWorkstationType,
} from "@/utils/formatters";
import { Crown, FileSpreadsheet, Lock, Printer } from "lucide-react";
import { useState } from "react";

interface OfficialPrintPreviewProps {
  protocol: NoiseProtocol;
}

export function OfficialPrintPreview({ protocol }: OfficialPrintPreviewProps) {
  const { isPro, reportCredits, isReportUnlockedForCuit } = useSubscription();
  const [verifyFormat, setVerifyFormat] = useState<ExportFormat | null>(null);

  const reportUnlocked = isReportUnlockedForCuit(protocol.establishment.cuit);
  const canAccessExcel = isPro || reportUnlocked || reportCredits > 0;
  // La marca de agua SOLO desaparece si es Pro (Mensual/Anual) o si ya se desbloqueó ESTE C.U.I.T.
  const showFreeWatermark = !reportUnlocked;

  const WatermarkOverlay = () =>
    showFreeWatermark ? (
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-10 flex items-center justify-center overflow-hidden"
      >
        <div className="-rotate-25 flex flex-col items-center justify-center opacity-15">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo-precisohys.png"
            alt="Marca de agua Preciso H&S"
            className="w-72 sm:w-96 h-auto object-contain grayscale"
          />
          <p className="mt-2 text-xs sm:text-sm font-black uppercase tracking-[0.35em] text-slate-900">
            precisohys · versión gratuita
          </p>
        </div>
      </div>
    ) : null;
  const fechaMedicion = protocol.context.measurementEndDate
    ? `${formatDateAr(protocol.context.measurementDate)} al ${formatDateAr(
        protocol.context.measurementEndDate
      )}`
    : formatDateAr(protocol.context.measurementDate);

  const hasFractionCalculations = protocol.measurements.some(
    (m) => m.measurementMethod === "suma_fracciones" && m.periods.length > 0
  );

  return (
    <div className="space-y-6">
      {/* Barra de acciones (oculta al imprimir) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div>
          <h2 className="text-sm font-bold text-slate-900">
            Vista Previa Oficial — Anexo Resolución S.R.T. N° 85/12 (3 Hojas)
          </h2>
          <p className="text-xs text-slate-500">
            Formato listo para imprimir o guardar como PDF desde el navegador, más descarga directa a Excel (.xlsx).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setVerifyFormat("excel")}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
              canAccessExcel
                ? "border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                : "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
            }`}
          >
            {canAccessExcel ? (
              <FileSpreadsheet className="h-4 w-4" />
            ) : (
              <Lock className="h-3.5 w-3.5" />
            )}
            Descargar Excel (.xlsx)
            {!canAccessExcel && (
              <span className="inline-flex items-center gap-0.5 rounded bg-amber-200 px-1 py-0.5 text-[9px] font-bold">
                <Crown className="h-2.5 w-2.5" /> PAGO
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setVerifyFormat("pdf")}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
          >
            <Printer className="h-4 w-4" />
            Imprimir / Guardar PDF Oficial
          </button>
        </div>
      </div>

      <ExportVerifyModal
        open={verifyFormat !== null}
        format={verifyFormat ?? "pdf"}
        protocol={protocol}
        onClose={() => setVerifyFormat(null)}
        onConfirmedExport={(fmt) => {
          if (fmt === "excel") {
            exportProtocolToExcel(protocol);
          } else {
            // Breve pausa para permitir que React quite la marca de agua si acaba de desbloquear con crédito
            setTimeout(() => window.print(), 180);
          }
        }}
      />

      {/* ===================================================================
          HOJA 1/3 — DATOS
         =================================================================== */}
      <div className="print-sheet relative overflow-hidden mx-auto max-w-[900px] border border-slate-300 bg-white p-6 text-black shadow-sm">
        <WatermarkOverlay />
        <div className="text-right text-[11px] font-semibold">ANEXO</div>
        <div className="bg-black py-1.5 text-center text-sm font-bold tracking-wide text-white">
          PROTOCOLO DE MEDICIÓN DE RUIDO EN EL AMBIENTE LABORAL
        </div>

        {/* Bloque Datos del establecimiento */}
        <table className="mt-3 w-full border-collapse border-2 border-black text-xs">
          <thead>
            <tr>
              <th
                colSpan={2}
                className="border border-black bg-[#D9D9D9] py-1 text-center font-bold"
              >
                Datos del establecimiento
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={2} className="border border-black px-2 py-1.5">
                <span className="text-[10px]">(1)</span> <strong>Razón Social:</strong>{" "}
                {protocol.establishment.razonSocial}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="border border-black px-2 py-1.5">
                <span className="text-[10px]">(2)</span> <strong>Dirección:</strong>{" "}
                {protocol.establishment.direccion}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="border border-black px-2 py-1.5">
                <span className="text-[10px]">(3)</span> <strong>Localidad:</strong>{" "}
                {protocol.establishment.localidad}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="border border-black px-2 py-1.5">
                <span className="text-[10px]">(4)</span> <strong>Provincia:</strong>{" "}
                {protocol.establishment.provincia}
              </td>
            </tr>
            <tr>
              <td className="w-1/3 border border-black px-2 py-1.5">
                <span className="text-[10px]">(5)</span> <strong>C.P.:</strong>{" "}
                {protocol.establishment.codigoPostal}
              </td>
              <td className="border border-black px-2 py-1.5">
                <span className="text-[10px]">(6)</span> <strong>C.U.I.T.:</strong>{" "}
                {protocol.establishment.cuit}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Bloque Datos para la medición */}
        <table className="mt-3 w-full border-collapse border-2 border-black text-xs">
          <thead>
            <tr>
              <th
                colSpan={3}
                className="border border-black bg-[#D9D9D9] py-1 text-center font-bold"
              >
                Datos para la medición
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={3} className="border border-black px-2 py-2">
                <span className="text-[10px]">(7)</span>{" "}
                <strong>Marca, modelo y número de serie del instrumento utilizado:</strong>
                <div className="mt-1">
                  {protocol.context.instrumentBrandModelSerial} ({protocol.context.instrumentClass})
                </div>
              </td>
            </tr>
            <tr>
              <td colSpan={3} className="border border-black px-2 py-1.5">
                <span className="text-[10px]">(8)</span>{" "}
                <strong>
                  Fecha del certificado de calibración del instrumento utilizado en la medición:
                </strong>{" "}
                {formatDateAr(protocol.context.calibrationCertificateDate)}
              </td>
            </tr>
            <tr>
              <td className="w-1/3 border border-black px-2 py-1.5">
                <span className="text-[10px]">(9)</span> <strong>Fecha de la medición:</strong>
                <div>{fechaMedicion}</div>
              </td>
              <td className="w-1/3 border border-black px-2 py-1.5">
                <span className="text-[10px]">(10)</span> <strong>Hora de inicio:</strong>
                <div>{protocol.context.startTime}</div>
              </td>
              <td className="w-1/3 border border-black px-2 py-1.5">
                <span className="text-[10px]">(11)</span> <strong>Hora finalización:</strong>
                <div>{protocol.context.endTime}</div>
              </td>
            </tr>
            <tr>
              <td colSpan={3} className="border border-black px-2 py-2">
                <span className="text-[10px]">(12)</span>{" "}
                <strong>Horarios/turnos habituales de trabajo:</strong>
                <div className="mt-1">{protocol.context.workShiftsDescription}</div>
              </td>
            </tr>
            <tr>
              <td colSpan={3} className="border border-black px-2 py-2 min-h-[68px] align-top">
                <span className="text-[10px]">(13)</span>{" "}
                <strong>Describa las condiciones normales y/o habituales de trabajo.</strong>
                <div className="mt-1 whitespace-pre-line">
                  {protocol.context.normalWorkingConditions || "—"}
                </div>
              </td>
            </tr>
            <tr>
              <td colSpan={3} className="border border-black px-2 py-2 min-h-[68px] align-top">
                <span className="text-[10px]">(14)</span>{" "}
                <strong>Describa las condiciones de trabajo al momento de la medición.</strong>
                <div className="mt-1 whitespace-pre-line">
                  {protocol.context.measurementWorkingConditions || "—"}
                </div>
              </td>
            </tr>
          </tbody>
        </table>

        {/* Bloque Documentación adjunta */}
        <table className="mt-3 w-full border-collapse border-2 border-black text-xs">
          <thead>
            <tr>
              <th className="border border-black bg-[#D9D9D9] py-1 text-center font-bold">
                Documentación que se adjuntará a la medición
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-black px-2 py-1.5">
                <span className="text-[10px]">(15)</span> Certificado de calibración:{" "}
                <strong>
                  {protocol.context.hasCalibrationCertificateAttached ? "[X] Se adjunta" : "[ ] Pendiente"}
                </strong>
              </td>
            </tr>
            <tr>
              <td className="border border-black px-2 py-1.5">
                <span className="text-[10px]">(16)</span> Plano o croquis:{" "}
                <strong>
                  {protocol.context.hasFloorPlanAttached ? "[X] Se adjunta" : "[ ] Pendiente"}
                </strong>
              </td>
            </tr>
          </tbody>
        </table>

        <div className="mt-4 flex items-end justify-between text-xs">
          <div className="text-[10px] text-slate-600">
            Resolución S.R.T. N° 85/12
            {showFreeWatermark && " · Generado en Plan Gratuito App Ruido SRT"}
          </div>
          <div className="text-right">
            <div className="mb-6 font-semibold">Hoja 1/3</div>
            <div className="w-72 border-t border-dotted border-black pt-1 text-center text-[11px]">
              Firma, aclaración y registro del Profesional interviniente.
              {protocol.professional.fullName && (
                <div className="font-semibold">
                  {protocol.professional.fullName} — {protocol.professional.registrationNumber}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================
          HOJA 2/3 — GRILLA 1 (DATOS DE LA MEDICIÓN)
         =================================================================== */}
      <div className="print-sheet print-landscape relative overflow-x-auto mx-auto max-w-[1180px] border border-slate-300 bg-white p-6 text-black shadow-sm">
        <WatermarkOverlay />
        <div className="text-right text-[11px] font-semibold">ANEXO</div>
        <div className="bg-black py-1.5 text-center text-sm font-bold tracking-wide text-white">
          PROTOCOLO DE MEDICIÓN DE RUIDO EN EL AMBIENTE LABORAL
        </div>

        <table className="mt-2 w-full border-collapse border-2 border-black text-[11px]">
          <tbody>
            <tr>
              <td colSpan={7} className="border border-black px-2 py-1">
                <span className="text-[9px]">(17)</span> <strong>Razón social:</strong>{" "}
                {protocol.establishment.razonSocial}
              </td>
              <td colSpan={4} className="border border-black px-2 py-1">
                <span className="text-[9px]">(18)</span> <strong>C.U.I.T.:</strong>{" "}
                {protocol.establishment.cuit}
              </td>
            </tr>
            <tr>
              <td colSpan={4} className="border border-black px-2 py-1">
                <span className="text-[9px]">(19)</span> <strong>Dirección:</strong>{" "}
                {protocol.establishment.direccion}
              </td>
              <td colSpan={3} className="border border-black px-2 py-1">
                <span className="text-[9px]">(20)</span> <strong>Localidad:</strong>{" "}
                {protocol.establishment.localidad}
              </td>
              <td colSpan={1} className="border border-black px-2 py-1">
                <span className="text-[9px]">(21)</span> <strong>C.P.:</strong>{" "}
                {protocol.establishment.codigoPostal}
              </td>
              <td colSpan={3} className="border border-black px-2 py-1">
                <span className="text-[9px]">(22)</span> <strong>Provincia:</strong>{" "}
                {protocol.establishment.provincia}
              </td>
            </tr>
            <tr>
              <th
                colSpan={11}
                className="border border-black bg-[#D9D9D9] py-1 text-center font-bold"
              >
                DATOS DE LA MEDICIÓN
              </th>
            </tr>
            <tr className="text-center font-semibold text-[10px]">
              <th rowSpan={2} className="border border-black p-1 w-12">
                (23) Punto de medición
              </th>
              <th rowSpan={2} className="border border-black p-1">
                (24) Sector
              </th>
              <th rowSpan={2} className="border border-black p-1">
                (25) Puesto / Puesto tipo / Puesto móvil
              </th>
              <th rowSpan={2} className="border border-black p-1 w-16">
                (26) Tiempo de exposición (Te, h)
              </th>
              <th rowSpan={2} className="border border-black p-1 w-20">
                (27) Tiempo de integración
              </th>
              <th rowSpan={2} className="border border-black p-1 w-24">
                (28) Características generales del ruido
              </th>
              <th rowSpan={2} className="border border-black p-1 w-20">
                (29) RUIDO DE IMPULSO O IMPACTO LC pico (dBC)
              </th>
              <th colSpan={3} className="border border-black p-1">
                SONIDO CONTINUO o INTERMITENTE
              </th>
              <th rowSpan={2} className="border border-black p-1 w-16">
                (33) ¿Cumple? (SI / NO)
              </th>
            </tr>
            <tr className="text-center font-semibold text-[10px]">
              <th className="border border-black p-1 w-20">
                (30) Nivel integrado (LAeq,Te en dBA)
              </th>
              <th className="border border-black p-1 w-20">
                (31) Resultado suma de fracciones
              </th>
              <th className="border border-black p-1 w-16">(32) Dosis (%)</th>
            </tr>

            {protocol.measurements.flatMap((pt) => {
              const ev = evaluateMeasurementPoint(pt, protocol.criterion);
              const puestoFull = `${pt.workstation} (${formatWorkstationType(pt.workstationType)})`;

              if (pt.measurementMethod === "suma_fracciones" && ev.periodEvaluations.length > 0) {
                return ev.periodEvaluations.map((pe, idx) => {
                  const perSrc = pt.periods.find((x) => x.id === pe.periodId);
                  return (
                    <tr key={`${pt.id}-${pe.periodId}`} className="text-center">
                      {idx === 0 && (
                        <>
                          <td
                            rowSpan={ev.periodEvaluations.length}
                            className="border border-black p-1 font-semibold"
                          >
                            {pt.pointNumber}
                          </td>
                          <td
                            rowSpan={ev.periodEvaluations.length}
                            className="border border-black p-1 text-left"
                          >
                            {pt.sector}
                          </td>
                        </>
                      )}
                      <td className="border border-black p-1 text-left">
                        {idx === 0 ? `${puestoFull} — ` : ""}
                        {pe.label}
                      </td>
                      <td className="border border-black p-1">
                        {roundNumber(pe.exposureHours, 2)} h
                      </td>
                      <td className="border border-black p-1">
                        {perSrc?.integrationTime || pt.integrationTime}
                      </td>
                      {idx === 0 && (
                        <>
                          <td
                            rowSpan={ev.periodEvaluations.length}
                            className="border border-black p-1"
                          >
                            {formatNoiseCharacteristic(pt.noiseCharacteristic)}
                          </td>
                          <td
                            rowSpan={ev.periodEvaluations.length}
                            className="border border-black p-1"
                          >
                            {pt.lcPeakDbc ?? "—"}
                          </td>
                        </>
                      )}
                      <td className="border border-black p-1 font-semibold">{pe.laeqDba}</td>
                      {idx === 0 && (
                        <>
                          <td
                            rowSpan={ev.periodEvaluations.length}
                            className="border border-black p-1 font-bold"
                          >
                            {ev.fractionSum ?? "—"}
                          </td>
                          <td
                            rowSpan={ev.periodEvaluations.length}
                            className="border border-black p-1"
                          >
                            —
                          </td>
                          <td
                            rowSpan={ev.periodEvaluations.length}
                            className={`border border-black p-1 font-bold ${
                              ev.complies === "NO" ? "text-red-700" : ""
                            }`}
                          >
                            {ev.complies}
                          </td>
                        </>
                      )}
                    </tr>
                  );
                });
              }

              return [
                <tr key={pt.id} className="text-center">
                  <td className="border border-black p-1 font-semibold">{pt.pointNumber}</td>
                  <td className="border border-black p-1 text-left">{pt.sector}</td>
                  <td className="border border-black p-1 text-left">{puestoFull}</td>
                  <td className="border border-black p-1">
                    {pt.exposureHoursTe !== null ? `${pt.exposureHoursTe} h` : "—"}
                  </td>
                  <td className="border border-black p-1">{pt.integrationTime}</td>
                  <td className="border border-black p-1">
                    {formatNoiseCharacteristic(pt.noiseCharacteristic)}
                  </td>
                  <td className="border border-black p-1">{pt.lcPeakDbc ?? "—"}</td>
                  <td className="border border-black p-1 font-semibold">
                    {pt.measurementMethod === "laeq_unico" && pt.laeqDba !== null
                      ? pt.laeqDba
                      : "—"}
                  </td>
                  <td className="border border-black p-1">—</td>
                  <td className="border border-black p-1 font-semibold">
                    {pt.measurementMethod === "dosimetria" && ev.projectedDosePercent !== null
                      ? `${ev.projectedDosePercent}%`
                      : "—"}
                  </td>
                  <td
                    className={`border border-black p-1 font-bold ${
                      ev.complies === "NO" ? "text-red-700" : ""
                    }`}
                  >
                    {ev.complies}
                  </td>
                </tr>,
              ];
            })}

            <tr>
              <td colSpan={11} className="border border-black p-2 text-left align-top min-h-[48px]">
                <span className="text-[9px]">(34)</span> <strong>Información adicional:</strong>
                <div className="mt-1 whitespace-pre-line">{protocol.additionalInfo || "—"}</div>
              </td>
            </tr>
          </tbody>
        </table>

        <div className="mt-4 flex items-end justify-between text-xs">
          <div className="text-[10px] text-slate-600">
            Resolución S.R.T. N° 85/12
            {showFreeWatermark && " · Generado en Plan Gratuito App Ruido SRT"}
          </div>
          <div className="text-right">
            <div className="mb-6 font-semibold">Hoja 2/3</div>
            <div className="w-72 border-t border-dotted border-black pt-1 text-center text-[11px]">
              Firma, aclaración y registro del Profesional interviniente.
              {protocol.professional.fullName && (
                <div className="font-semibold">
                  {protocol.professional.fullName} — {protocol.professional.registrationNumber}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================
          HOJA 3/3 — GRILLA 2 (ANÁLISIS Y MEJORAS)
         =================================================================== */}
      <div className="print-sheet print-landscape relative overflow-hidden mx-auto max-w-[1180px] border border-slate-300 bg-white p-6 text-black shadow-sm">
        <WatermarkOverlay />
        <div className="text-right text-[11px] font-semibold">ANEXO</div>
        <div className="bg-black py-1.5 text-center text-sm font-bold tracking-wide text-white">
          PROTOCOLO DE MEDICIÓN DE RUIDO EN EL AMBIENTE LABORAL
        </div>

        <table className="mt-2 w-full border-collapse border-2 border-black text-xs">
          <tbody>
            <tr>
              <td colSpan={2} className="border border-black px-2 py-1">
                <span className="text-[9px]">(35)</span> <strong>Razón social:</strong>{" "}
                {protocol.establishment.razonSocial}
              </td>
              <td className="border border-black px-2 py-1">
                <span className="text-[9px]">(36)</span> <strong>C.U.I.T.:</strong>{" "}
                {protocol.establishment.cuit}
              </td>
            </tr>
            <tr>
              <td className="border border-black px-2 py-1">
                <span className="text-[9px]">(37)</span> <strong>Dirección:</strong>{" "}
                {protocol.establishment.direccion}
              </td>
              <td className="border border-black px-2 py-1">
                <span className="text-[9px]">(38)</span> <strong>Localidad:</strong>{" "}
                {protocol.establishment.localidad}
              </td>
              <td className="border border-black px-2 py-1">
                <span className="text-[9px]">(39)</span> <strong>C.P.:</strong>{" "}
                {protocol.establishment.codigoPostal} · <span className="text-[9px]">(40)</span>{" "}
                <strong>Provincia:</strong> {protocol.establishment.provincia}
              </td>
            </tr>
            <tr>
              <th
                colSpan={3}
                className="border border-black bg-[#D9D9D9] py-1 text-center font-bold"
              >
                Análisis de los Datos y Mejoras a Realizar
              </th>
            </tr>
            <tr>
              <th className="w-[45%] border border-black p-1.5 text-center font-bold">
                (41) Conclusiones.
              </th>
              <th colSpan={2} className="w-[55%] border border-black p-1.5 text-center font-bold">
                (42) Recomendaciones para adecuar el nivel de ruido a la legislación vigente.
              </th>
            </tr>
            <tr>
              <td className="h-72 border border-black p-3 align-top whitespace-pre-line leading-relaxed">
                {protocol.conclusions || "—"}
              </td>
              <td
                colSpan={2}
                className="h-72 border border-black p-3 align-top whitespace-pre-line leading-relaxed"
              >
                {protocol.recommendations || "—"}
              </td>
            </tr>
          </tbody>
        </table>

        <div className="mt-4 flex items-end justify-between text-xs">
          <div className="text-[10px] text-slate-600">
            Resolución S.R.T. N° 85/12
            {showFreeWatermark && " · Generado en Plan Gratuito App Ruido SRT"}
          </div>
          <div className="text-right">
            <div className="mb-6 font-semibold">Hoja 3/3</div>
            <div className="w-72 border-t border-dotted border-black pt-1 text-center text-[11px]">
              Firma, aclaración y registro del Profesional interviniente.
              {protocol.professional.fullName && (
                <div className="font-semibold">
                  {protocol.professional.fullName} — {protocol.professional.registrationNumber}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ===================================================================
          ANEXO ADJUNTO: MEMORIA DE CÁLCULOS (Exigido por punto 31 del Instructivo)
         =================================================================== */}
      {hasFractionCalculations && (
        <div className="print-sheet relative overflow-hidden mx-auto max-w-[900px] border border-slate-300 bg-white p-6 text-black shadow-sm">
          <WatermarkOverlay />
          <div className="bg-slate-900 py-1.5 text-center text-xs font-bold tracking-wide text-white">
            ANEXO ADJUNTO — MEMORIA DE CÁLCULOS (SUMA DE FRACCIONES · PUNTO 31 INSTRUCTIVO RES. SRT 85/12)
          </div>
          <p className="mt-2 text-xs">
            <strong>Establecimiento:</strong> {protocol.establishment.razonSocial} |{" "}
            <strong>C.U.I.T.:</strong> {protocol.establishment.cuit}
          </p>

          <div className="mt-3 space-y-4">
            {protocol.measurements
              .filter((m) => m.measurementMethod === "suma_fracciones")
              .map((pt) => {
                const ev = evaluateMeasurementPoint(pt, protocol.criterion);
                return (
                  <div key={pt.id} className="border border-black p-3 text-xs">
                    <p className="font-bold">
                      Punto N° {pt.pointNumber} — {pt.sector} / {pt.workstation}
                    </p>
                    <table className="mt-2 w-full border-collapse border border-black text-[11px]">
                      <thead className="bg-slate-100">
                        <tr>
                          <th className="border border-black p-1">Período</th>
                          <th className="border border-black p-1">C (horas)</th>
                          <th className="border border-black p-1">LAeq (dBA)</th>
                          <th className="border border-black p-1">T máx permitido</th>
                          <th className="border border-black p-1">Fracción C/T</th>
                        </tr>
                      </thead>
                      <tbody>
                        {ev.periodEvaluations.map((pe) => (
                          <tr key={pe.periodId} className="text-center">
                            <td className="border border-black p-1 text-left">{pe.label}</td>
                            <td className="border border-black p-1">
                              {roundNumber(pe.exposureHours, 2)}
                            </td>
                            <td className="border border-black p-1">{pe.laeqDba}</td>
                            <td className="border border-black p-1">{pe.matchedTableLabel}</td>
                            <td className="border border-black p-1 font-mono">
                              {pe.formulaPiece}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <p className="mt-2 font-mono font-bold">
                      Resultado: {ev.fractionFormulaText} → Cumple: {ev.complies}
                    </p>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}
