"use client";

import { NoiseProtocol } from "@/features/protocol/types";
import { useSubscription } from "@/features/subscription/SubscriptionContext";
import { evaluateMeasurementPoint } from "@/services/noiseCalculations";
import {
  computeProtocolValidity,
  formatDateAr,
  isValidCuitFormat,
} from "@/utils/formatters";
import {
  AlertTriangle,
  CheckCircle2,
  Crown,
  Eye,
  FileSpreadsheet,
  Lock,
  Printer,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import { useState } from "react";

export type ExportFormat = "pdf" | "excel";

interface ExportVerifyModalProps {
  open: boolean;
  format: ExportFormat;
  protocol: NoiseProtocol;
  onClose: () => void;
  onConfirmedExport: (format: ExportFormat) => void;
}

export function ExportVerifyModal({
  open,
  format,
  protocol,
  onClose,
  onConfirmedExport,
}: ExportVerifyModalProps) {
  const {
    planTier,
    isPro,
    reportCredits,
    unlockedReports,
    isReportUnlockedForCuit,
    unlockReportForCuit,
    openPricingModal,
  } = useSubscription();

  const [unlocking, setUnlocking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const cuitOk = isValidCuitFormat(protocol.establishment.cuit);
  const razonSocialOk = protocol.establishment.razonSocial.trim().length > 0;
  const validity = computeProtocolValidity(protocol.context.measurementDate);

  const evaluations = protocol.measurements.map((pt) => ({
    pt,
    ev: evaluateMeasurementPoint(pt, protocol.criterion),
  }));
  const pendingPoints = evaluations.filter((x) => x.ev.complies === "PENDIENTE").length;
  const nonCompliantPoints = evaluations.filter((x) => x.ev.complies === "NO").length;

  const warnings: string[] = [];
  if (!razonSocialOk) warnings.push("Falta completar la Razón Social (campo 1).");
  if (!cuitOk) warnings.push("Falta un C.U.I.T. válido de 11 dígitos (campo 6).");
  if (!protocol.context.instrumentBrandModelSerial.trim()) {
    warnings.push("Falta indicar marca, modelo y N° de serie del instrumento (campo 7).");
  }
  if (pendingPoints > 0) {
    warnings.push(`Hay ${pendingPoints} punto(s) de medición en estado PENDIENTE en Grilla 1.`);
  }
  if (!protocol.professional.fullName.trim()) {
    warnings.push("Falta completar el nombre y matrícula del Profesional interviniente.");
  }

  const alreadyUnlocked = isReportUnlockedForCuit(protocol.establishment.cuit);
  const needsCreditConsume = !isPro && !alreadyUnlocked && reportCredits > 0;
  const lockedForDifferentCuit =
    !isPro && !alreadyUnlocked && reportCredits === 0 && (planTier === "single_report" || unlockedReports.length > 0);
  const isExcelBlocked = format === "excel" && !isPro && !alreadyUnlocked && reportCredits === 0;

  const handleConfirm = async () => {
    setError(null);

    // Excel bloqueado si no es Pro, no tiene crédito y este CUIT no está desbloqueado
    if (isExcelBlocked) {
      onClose();
      openPricingModal(
        unlockedReports.length > 0
          ? `Tu crédito "Por 1 Informe" ya se usó para ${unlockedReports[0].razonSocial} (C.U.I.T. ${unlockedReports[0].cuitFormatted}). Adquirí otro informe ($10.000) o pasate al Abono Mensual ilimitado ($20.000).`
          : "La exportación a Excel oficial (.xlsx de 5 hojas) está disponible desde el plan Por 1 Informe ($10.000) o Abono Mensual/Anual."
      );
      return;
    }

    // Si tiene crédito "Por 1 Informe" disponible y este CUIT todavía no se desbloqueó -> consumir y fijar CUIT en servidor
    if (needsCreditConsume) {
      if (!razonSocialOk || !cuitOk) {
        setError(
          "Para consumir tu crédito de 'Por 1 Informe' sin marca de agua debés completar Razón Social y un C.U.I.T. válido de 11 dígitos en la Hoja 1/3."
        );
        return;
      }

      setUnlocking(true);
      const res = await unlockReportForCuit({
        protocolId: protocol.id,
        cuit: protocol.establishment.cuit,
        razonSocial: protocol.establishment.razonSocial,
      });
      setUnlocking(false);

      if (!res.ok) {
        if (res.requiresUpgrade) {
          onClose();
          openPricingModal(res.error);
          return;
        }
        setError(res.error || "No se pudo confirmar el desbloqueo del informe.");
        return;
      }
    }

    onClose();
    onConfirmedExport(format);
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 p-0 sm:p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200">
        {/* Cabecera */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 bg-slate-950 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
              <Eye className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold">
                Vista Previa de Verificación antes de{" "}
                {format === "pdf" ? "Imprimir / Guardar PDF" : "Descargar Excel (.xlsx)"}
              </h2>
              <p className="text-[11px] text-slate-300">
                Revisá que los datos del establecimiento y las mediciones sean correctos antes de emitir el archivo.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Cerrar verificación"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Resumen del establecimiento */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Establecimiento (Hoja 1/3)
              </p>
              <p className="mt-1 font-bold text-slate-900">
                {protocol.establishment.razonSocial || "⚠ Sin Razón Social"}
              </p>
              <p className="text-slate-700">
                <strong>C.U.I.T.:</strong> {protocol.establishment.cuit || "⚠ Sin C.U.I.T."}
              </p>
              <p className="text-slate-600">
                {[
                  protocol.establishment.direccion,
                  protocol.establishment.localidad,
                  protocol.establishment.provincia,
                ]
                  .filter(Boolean)
                  .join(", ") || "Dirección sin completar"}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Medición y Vigencia (Art. 2° Res. 85/12)
              </p>
              <p className="mt-1 text-slate-800">
                <strong>Fecha:</strong> {formatDateAr(protocol.context.measurementDate) || "—"}
                {validity ? ` (vigente hasta ${validity.validUntilDisplay})` : ""}
              </p>
              <p className="text-slate-700 truncate">
                <strong>Instrumento:</strong>{" "}
                {protocol.context.instrumentBrandModelSerial || "Sin especificar"}
              </p>
              <p className="text-slate-700">
                <strong>Profesional:</strong>{" "}
                {protocol.professional.fullName
                  ? `${protocol.professional.fullName} (${protocol.professional.registrationNumber || "sin mat."})`
                  : "Sin completar"}
              </p>
            </div>
          </div>

          {/* Mini tabla de verificación de puntos */}
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-800">
              <span>Resumen Grilla 1 ({evaluations.length} punto/s)</span>
              <span className={nonCompliantPoints > 0 ? "text-red-700" : "text-emerald-700"}>
                {nonCompliantPoints > 0
                  ? `${nonCompliantPoints} NO cumple(n)`
                  : "Todos conformes"}
              </span>
            </div>
            <div className="max-h-44 overflow-y-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-3 py-1.5">Pto</th>
                    <th className="px-3 py-1.5">Sector / Puesto</th>
                    <th className="px-3 py-1.5">Valor clave</th>
                    <th className="px-3 py-1.5 text-center">Cumple</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {evaluations.map(({ pt, ev }) => (
                    <tr key={pt.id}>
                      <td className="px-3 py-1.5 font-bold">{pt.pointNumber}</td>
                      <td className="px-3 py-1.5">
                        <span className="font-semibold text-slate-800">
                          {pt.sector || "Sin sector"}
                        </span>{" "}
                        <span className="text-slate-500">· {pt.workstation || "Sin puesto"}</span>
                      </td>
                      <td className="px-3 py-1.5 font-mono text-slate-700">
                        {pt.measurementMethod === "suma_fracciones"
                          ? `Σ=${ev.fractionSum ?? "-"}`
                          : pt.measurementMethod === "dosimetria"
                          ? `Dosis ${ev.projectedDosePercent ?? "-"}%`
                          : pt.laeqDba !== null
                          ? `${pt.laeqDba} dBA`
                          : pt.lcPeakDbc !== null
                          ? `Pico ${pt.lcPeakDbc} dBC`
                          : "—"}
                      </td>
                      <td className="px-3 py-1.5 text-center font-bold">
                        {ev.complies === "SI" ? (
                          <span className="inline-flex items-center gap-0.5 text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" /> SI
                          </span>
                        ) : ev.complies === "NO" ? (
                          <span className="inline-flex items-center gap-0.5 text-red-700">
                            <XCircle className="h-3.5 w-3.5" /> NO
                          </span>
                        ) : (
                          <span className="text-amber-700">PEND.</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Alertas de datos faltantes */}
          {warnings.length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-1">
              <p className="flex items-center gap-1.5 font-bold">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Revisá estos puntos antes de descargar:
              </p>
              <ul className="list-disc pl-5 space-y-0.5">
                {warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Estado de licencia / consumo de crédito para este C.U.I.T. */}
          {isPro || alreadyUnlocked ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs text-emerald-950">
              <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
              <div>
                <p className="font-bold">
                  {isPro
                    ? "Abono Pro Activo · Descarga limpia ilimitada sin marca de agua"
                    : `Informe ya desbloqueado para C.U.I.T. ${protocol.establishment.cuit}`}
                </p>
                <p className="mt-0.5 text-emerald-800">
                  {isPro
                    ? "Podés descargar PDF sin marca de agua y Excel cuantas veces necesites."
                    : "Podés corregir datos y volver a descargar PDF limpio o Excel para este mismo establecimiento sin consumir otro crédito."}
                </p>
              </div>
            </div>
          ) : needsCreditConsume ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-cyan-300 bg-cyan-50 px-3.5 py-3 text-xs text-cyan-950">
              <Crown className="h-4 w-4 shrink-0 mt-0.5 text-cyan-700" />
              <div>
                <p className="font-bold">
                  Confirmación de consumo de crédito «Por 1 Informe» (te queda(n) {reportCredits})
                </p>
                <p className="mt-1 leading-relaxed">
                  Al confirmar la descarga se consumirá <strong>1 crédito</strong> y quedará
                  vinculado de forma definitiva al establecimiento{" "}
                  <strong>{protocol.establishment.razonSocial || "(completar)"}</strong> (C.U.I.T.{" "}
                  <strong>{protocol.establishment.cuit || "(completar)"}</strong>). Luego podrás
                  editar y volver a descargar <strong>este mismo C.U.I.T.</strong> sin marca de
                  agua, pero no otra empresa distinta.
                </p>
              </div>
            </div>
          ) : lockedForDifferentCuit ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-xs text-amber-950">
              <Lock className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
              <div>
                <p className="font-bold">Tu crédito «Por 1 Informe» ya fue usado en otro C.U.I.T.</p>
                <p className="mt-0.5">
                  Crédito ya vinculado a{" "}
                  <strong>
                    {unlockedReports[0]?.razonSocial} ({unlockedReports[0]?.cuitFormatted})
                  </strong>
                  . Para este nuevo establecimiento el PDF saldrá con marca de agua{" "}
                  <em>precisohys</em> y Excel permanece bloqueado hasta adquirir otro informe
                  (\$10.000) o el Abono Mensual (\$20.000).
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-xs text-slate-700">
              <Lock className="h-4 w-4 shrink-0 mt-0.5 text-slate-500" />
              <div>
                <p className="font-bold text-slate-900">Plan Gratuito</p>
                <p className="mt-0.5">
                  {format === "pdf"
                    ? "El PDF se generará con la marca de agua precisohys. Si querés quitarla, podés elegir Por 1 Informe ($10.000) o Abono Mensual ($20.000)."
                    : "La descarga de Excel oficial (.xlsx) requiere Por 1 Informe ($10.000) o Abono Mensual/Anual."}
                </p>
              </div>
            </div>
          )}

          {error && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          {/* Botones de acción */}
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Volver a revisar / corregir
            </button>

            <button
              type="button"
              disabled={unlocking}
              onClick={() => void handleConfirm()}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors disabled:opacity-50 ${
                isExcelBlocked
                  ? "bg-amber-400 text-slate-950 hover:bg-amber-300"
                  : format === "excel"
                  ? "bg-emerald-600 text-white hover:bg-emerald-700"
                  : "bg-slate-950 text-white hover:bg-cyan-700"
              }`}
            >
              {format === "excel" ? (
                <FileSpreadsheet className="h-4 w-4" />
              ) : (
                <Printer className="h-4 w-4" />
              )}
              {unlocking
                ? "Desbloqueando informe..."
                : isExcelBlocked
                ? "Ver planes para descargar Excel"
                : needsCreditConsume
                ? `Usar 1 crédito y ${format === "pdf" ? "emitir PDF limpio" : "descargar Excel"}`
                : format === "pdf"
                ? "Confirmar e Imprimir / Guardar PDF"
                : "Confirmar y Descargar Excel (.xlsx)"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
