"use client";

import { FieldHelpBadge } from "@/components/FieldHelpBadge";
import { NoiseProtocol, ProtocolAttachment } from "@/features/protocol/types";
import { useSubscription } from "@/features/subscription/SubscriptionContext";
import { computeProtocolValidity, formatCuit, isValidCuitFormat } from "@/utils/formatters";
import {
  AlertTriangle,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  Crown,
  FileUp,
  Gauge,
  Lock,
  Paperclip,
  Trash2,
} from "lucide-react";
import { ChangeEvent } from "react";

interface Sheet1DatosProps {
  protocol: NoiseProtocol;
  onChange: (updater: (prev: NoiseProtocol) => NoiseProtocol) => void;
  onAskAgent: (question: string, fieldNumber?: number) => void;
}

const PROVINCIAS_AR = [
  "Buenos Aires",
  "Ciudad Autónoma de Buenos Aires",
  "Catamarca",
  "Chaco",
  "Chubut",
  "Córdoba",
  "Corrientes",
  "Entre Ríos",
  "Formosa",
  "Jujuy",
  "La Pampa",
  "La Rioja",
  "Mendoza",
  "Misiones",
  "Neuquén",
  "Río Negro",
  "Salta",
  "San Juan",
  "San Luis",
  "Santa Cruz",
  "Santa Fe",
  "Santiago del Estero",
  "Tierra del Fuego",
  "Tucumán",
];

export function Sheet1Datos({ protocol, onChange, onAskAgent }: Sheet1DatosProps) {
  const { entitlements, openPricingModal } = useSubscription();
  const validity = computeProtocolValidity(protocol.context.measurementDate);
  const cuitEntered = protocol.establishment.cuit.trim().length > 0;
  const cuitValid = !cuitEntered || isValidCuitFormat(protocol.establishment.cuit);

  const handleFileUpload = (
    kind: ProtocolAttachment["kind"],
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : undefined;
      const attachment: ProtocolAttachment = {
        id: `att-${Date.now()}`,
        kind,
        fileName: file.name,
        fileType: file.type || "application/octet-stream",
        fileSize: file.size,
        uploadedAt: new Date().toISOString(),
        dataUrl: file.type.startsWith("image/") ? dataUrl : undefined,
      };
      onChange((prev) => ({
        ...prev,
        context: {
          ...prev.context,
          hasCalibrationCertificateAttached:
            kind === "certificado_calibracion"
              ? true
              : prev.context.hasCalibrationCertificateAttached,
          hasFloorPlanAttached:
            kind === "plano_croquis" ? true : prev.context.hasFloorPlanAttached,
        },
        attachments: [...prev.attachments, attachment],
      }));
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const removeAttachment = (id: string) => {
    onChange((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((a) => a.id !== id),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Banner de validez legal Art. 2° Res. SRT 85/12 */}
      {validity && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            validity.isExpired
              ? "border-red-200 bg-red-50 text-red-900"
              : validity.isExpiringSoon
              ? "border-amber-200 bg-amber-50 text-amber-900"
              : "border-emerald-200 bg-emerald-50 text-emerald-900"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {validity.isExpired ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
            ) : (
              <CalendarCheck2 className="h-4 w-4 shrink-0 text-emerald-700" />
            )}
            <span>
              <strong>Validez legal del Protocolo (Art. 2° Res. S.R.T. N° 85/12 — 12 meses):</strong>{" "}
              Vigente hasta el <strong>{validity.validUntilDisplay}</strong>{" "}
              {validity.isExpired
                ? `(vencido hace ${Math.abs(validity.daysRemaining)} días)`
                : `(restan ${validity.daysRemaining} días)`}
            </span>
          </div>
          <span className="text-xs font-medium opacity-80">Hoja 1/3 · Campos (1) al (16)</span>
        </div>
      )}

      {/* Sección 1: Datos del establecimiento */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Building2 className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Datos del establecimiento</h2>
            <p className="text-xs text-slate-500">
              Se replican automáticamente en los encabezados de Hoja 2/3 (17–22) y Hoja 3/3 (35–40).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700">
              <FieldHelpBadge fieldNumber={1} onAskAgent={onAskAgent} />
              Razón Social
            </label>
            <input
              type="text"
              value={protocol.establishment.razonSocial}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  establishment: { ...prev.establishment, razonSocial: e.target.value },
                }))
              }
              placeholder="Razón social completa del establecimiento o centro de trabajo"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>

          <div className="md:col-span-2">
            <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700">
              <FieldHelpBadge fieldNumber={2} onAskAgent={onAskAgent} />
              Dirección (domicilio real)
            </label>
            <input
              type="text"
              value={protocol.establishment.direccion}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  establishment: { ...prev.establishment, direccion: e.target.value },
                }))
              }
              placeholder="Calle, altura, parque industrial, nave..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700">
              <FieldHelpBadge fieldNumber={3} onAskAgent={onAskAgent} />
              Localidad
            </label>
            <input
              type="text"
              value={protocol.establishment.localidad}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  establishment: { ...prev.establishment, localidad: e.target.value },
                }))
              }
              placeholder="Localidad"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700">
              <FieldHelpBadge fieldNumber={4} onAskAgent={onAskAgent} />
              Provincia
            </label>
            <input
              list="provincias-ar"
              value={protocol.establishment.provincia}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  establishment: { ...prev.establishment, provincia: e.target.value },
                }))
              }
              placeholder="Seleccioná o escribí la provincia"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
            />
            <datalist id="provincias-ar">
              {PROVINCIAS_AR.map((prov) => (
                <option key={prov} value={prov} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700">
              <FieldHelpBadge fieldNumber={5} onAskAgent={onAskAgent} />
              Código Postal (C.P.)
            </label>
            <input
              type="text"
              value={protocol.establishment.codigoPostal}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  establishment: { ...prev.establishment, codigoPostal: e.target.value },
                }))
              }
              placeholder="Ej. 1650 o B1650"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700">
              <FieldHelpBadge fieldNumber={6} onAskAgent={onAskAgent} />
              C.U.I.T.
            </label>
            <input
              type="text"
              value={protocol.establishment.cuit}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  establishment: { ...prev.establishment, cuit: formatCuit(e.target.value) },
                }))
              }
              placeholder="XX-XXXXXXXX-X"
              className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                cuitValid
                  ? "border-slate-300 focus:border-cyan-600 focus:ring-cyan-100"
                  : "border-amber-400 bg-amber-50/40 focus:border-amber-500 focus:ring-amber-100"
              }`}
            />
            {!cuitValid && (
              <p className="mt-1 text-[11px] text-amber-700">
                El C.U.I.T. debe contener 11 dígitos (formato XX-XXXXXXXX-X).
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Sección 2: Datos para la medición */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-700 text-white">
            <Gauge className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Datos para la medición e instrumento</h2>
            <p className="text-xs text-slate-500">
              Requisitos mínimos: medidor integrador o dosímetro Clase/Tipo 2 (IRAM 4074 / IEC 804), filtro A y respuesta lenta.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700">
              <FieldHelpBadge fieldNumber={7} onAskAgent={onAskAgent} />
              Marca, modelo y número de serie del instrumento utilizado
            </label>
            <input
              type="text"
              value={protocol.context.instrumentBrandModelSerial}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  context: { ...prev.context, instrumentBrandModelSerial: e.target.value },
                }))
              }
              placeholder="Ej. Decibelímetro integrador Marca X, Modelo Y, N° Serie ZZZZ"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Clase / Tipo (IRAM 4074 / IEC 804)
            </label>
            <select
              value={protocol.context.instrumentClass}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  context: {
                    ...prev.context,
                    instrumentClass: e.target.value as NoiseProtocol["context"]["instrumentClass"],
                  },
                }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
            >
              <option value="Clase 1">Clase 1</option>
              <option value="Clase 2">Clase 2 (mínimo exigido)</option>
              <option value="Tipo 1">Tipo 1</option>
              <option value="Tipo 2">Tipo 2 (mínimo exigido)</option>
            </select>
          </div>

          <div className="md:col-span-3 flex flex-wrap gap-4 rounded-xl bg-slate-50 px-3.5 py-2.5 border border-slate-200">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={protocol.context.hasFilterAAndSlow}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    context: { ...prev.context, hasFilterAAndSlow: e.target.checked },
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-cyan-700 focus:ring-cyan-600"
              />
              Filtro de ponderación frecuencial &ldquo;A&rdquo; y respuesta temporal lenta (slow)
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={protocol.context.hasPeakDetector}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    context: { ...prev.context, hasPeakDetector: e.target.checked },
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-cyan-700 focus:ring-cyan-600"
              />
              Detector de pico ponderado C (para ruido de impulso o impacto)
            </label>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700">
              <FieldHelpBadge fieldNumber={8} onAskAgent={onAskAgent} />
              Fecha certificado calibración
            </label>
            <input
              type="date"
              value={protocol.context.calibrationCertificateDate}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  context: { ...prev.context, calibrationCertificateDate: e.target.value },
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700">
              <FieldHelpBadge fieldNumber={9} onAskAgent={onAskAgent} />
              Fecha de la medición (inicio)
            </label>
            <input
              type="date"
              value={protocol.context.measurementDate}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  context: { ...prev.context, measurementDate: e.target.value },
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Fecha última medición (si &gt; 1 día)
            </label>
            <input
              type="date"
              value={protocol.context.measurementEndDate}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  context: { ...prev.context, measurementEndDate: e.target.value },
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700">
              <FieldHelpBadge fieldNumber={10} onAskAgent={onAskAgent} />
              Hora de inicio
            </label>
            <input
              type="time"
              value={protocol.context.startTime}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  context: { ...prev.context, startTime: e.target.value },
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700">
              <FieldHelpBadge fieldNumber={11} onAskAgent={onAskAgent} />
              Hora de finalización
            </label>
            <input
              type="time"
              value={protocol.context.endTime}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  context: { ...prev.context, endTime: e.target.value },
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>

          <div className="md:col-span-3">
            <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700">
              <FieldHelpBadge fieldNumber={12} onAskAgent={onAskAgent} />
              Horarios / turnos habituales de trabajo (duración de jornada en horas)
            </label>
            <input
              type="text"
              value={protocol.context.workShiftsDescription}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  context: { ...prev.context, workShiftsDescription: e.target.value },
                }))
              }
              placeholder="Ej. Lunes a viernes de 08:00 a 16:00 hs (jornada laboral habitual de 8 horas)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>

          <div className="md:col-span-3">
            <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700">
              <FieldHelpBadge fieldNumber={13} onAskAgent={onAskAgent} />
              Describa las condiciones normales y/o habituales de trabajo
            </label>
            <textarea
              rows={3}
              value={protocol.context.normalWorkingConditions}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  context: { ...prev.context, normalWorkingConditions: e.target.value },
                }))
              }
              placeholder="Enumerar y describir las fuentes de ruido presentes y su condición habitual de funcionamiento..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>

          <div className="md:col-span-3">
            <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700">
              <FieldHelpBadge fieldNumber={14} onAskAgent={onAskAgent} />
              Describa las condiciones de trabajo al momento de la medición
            </label>
            <textarea
              rows={3}
              value={protocol.context.measurementWorkingConditions}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  context: { ...prev.context, measurementWorkingConditions: e.target.value },
                }))
              }
              placeholder="Indicar si fueron idénticas al punto (13) o detallar cualquier variación (equipos detenidos, guardavientos, ritmo, etc.)..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
            />
          </div>
        </div>
      </section>

      {/* Sección 3: Documentación que se adjuntará (15) y (16) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-white">
            <Paperclip className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Documentación que se adjuntará a la medición
            </h2>
            <p className="text-xs text-slate-500">
              Requisitos obligatorios del Anexo Res. S.R.T. N° 85/12 (puntos 15 y 16).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                <FieldHelpBadge fieldNumber={15} onAskAgent={onAskAgent} />
                Certificado de calibración (laboratorio)
              </span>
              <input
                type="checkbox"
                checked={protocol.context.hasCalibrationCertificateAttached}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    context: {
                      ...prev.context,
                      hasCalibrationCertificateAttached: e.target.checked,
                    },
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-emerald-600"
              />
            </div>
            {entitlements.attachmentsUpload ? (
              <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors">
                <FileUp className="h-3.5 w-3.5 text-cyan-700" />
                Cargar copia (PDF / Imagen)
                <input
                  type="file"
                  accept=".pdf,image/*"
                  className="hidden"
                  onChange={(e) => handleFileUpload("certificado_calibracion", e)}
                />
              </label>
            ) : (
              <button
                type="button"
                onClick={() =>
                  openPricingModal(
                    "La carga y archivo de certificados de calibración en el expediente está incluida en el Plan Pro."
                  )
                }
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition-colors"
              >
                <Lock className="h-3.5 w-3.5" />
                Adjuntar archivo
                <span className="inline-flex items-center gap-0.5 rounded bg-amber-200 px-1 py-0.5 text-[9px] font-bold">
                  <Crown className="h-2.5 w-2.5" /> PRO
                </span>
              </button>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                <FieldHelpBadge fieldNumber={16} onAskAgent={onAskAgent} />
                Plano o croquis (dimensiones, sectores, puestos)
              </span>
              <input
                type="checkbox"
                checked={protocol.context.hasFloorPlanAttached}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    context: { ...prev.context, hasFloorPlanAttached: e.target.checked },
                  }))
                }
                className="h-4 w-4 rounded border-slate-300 text-emerald-600"
              />
            </div>
            {entitlements.attachmentsUpload ? (
              <label className="mt-2 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors">
                <FileUp className="h-3.5 w-3.5 text-cyan-700" />
                Cargar plano / croquis (PDF / Imagen)
                <input
                  type="file"
                  accept=".pdf,image/*"
                  className="hidden"
                  onChange={(e) => handleFileUpload("plano_croquis", e)}
                />
              </label>
            ) : (
              <button
                type="button"
                onClick={() =>
                  openPricingModal(
                    "La carga y archivo del plano/croquis del establecimiento está incluida en el Plan Pro."
                  )
                }
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 transition-colors"
              >
                <Lock className="h-3.5 w-3.5" />
                Adjuntar plano / croquis
                <span className="inline-flex items-center gap-0.5 rounded bg-amber-200 px-1 py-0.5 text-[9px] font-bold">
                  <Crown className="h-2.5 w-2.5" /> PRO
                </span>
              </button>
            )}
          </div>
        </div>

        {protocol.attachments.length > 0 && (
          <div className="mt-4 space-y-2">
            <p className="text-xs font-semibold text-slate-600">Archivos adjuntados al expediente:</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {protocol.attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <div className="truncate">
                      <p className="font-semibold text-slate-800 truncate">{att.fileName}</p>
                      <p className="text-[11px] text-slate-500">
                        {att.kind === "certificado_calibracion"
                          ? "(15) Certificado de calibración"
                          : "(16) Plano o croquis"}{" "}
                        · {(att.fileSize / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeAttachment(att.id)}
                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    title="Quitar adjunto"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
