"use client";

import { FieldHelpBadge } from "@/components/FieldHelpBadge";
import { RECOMMENDATIONS_CATALOG } from "@/data/recommendationsCatalog";
import { NoiseProtocol } from "@/features/protocol/types";
import { useSubscription } from "@/features/subscription/SubscriptionContext";
import { evaluateMeasurementPoint } from "@/services/noiseCalculations";
import { Crown, FileCheck2, Lock, Plus, Sparkles, UserCheck } from "lucide-react";

interface Sheet3Grilla2Props {
  protocol: NoiseProtocol;
  onChange: (updater: (prev: NoiseProtocol) => NoiseProtocol) => void;
  onAskAgent: (question: string, fieldNumber?: number) => void;
}

export function Sheet3Grilla2({ protocol, onChange, onAskAgent }: Sheet3Grilla2Props) {
  const { entitlements, openPricingModal } = useSubscription();

  const generateConclusionsDraft = () => {
    if (!entitlements.autoDraftConclusions) {
      openPricingModal(
        "La generación automática de borradores de Conclusiones desde la Grilla 1 es una función del Plan Pro."
      );
      return;
    }
    const evals = protocol.measurements.map((pt) => ({
      pt,
      ev: evaluateMeasurementPoint(pt, protocol.criterion),
    }));

    const nonCompliant = evals.filter((x) => x.ev.complies === "NO");
    const compliant = evals.filter((x) => x.ev.complies === "SI");
    const peakExceeded = evals.filter((x) => x.ev.peakComplies === false);

    const lines: string[] = [];
    lines.push(
      `Se evaluaron ${evals.length} punto(s) de medición conforme al Protocolo de la Resolución S.R.T. N° 85/12 y la Guía Práctica N° 2 de la S.R.T.`
    );

    if (nonCompliant.length > 0) {
      lines.push(
        `\nNO CUMPLEN con los valores de exposición diaria permitidos (${nonCompliant.length} punto/s):`
      );
      for (const { pt, ev } of nonCompliant) {
        lines.push(
          `- Punto ${pt.pointNumber} (${pt.sector || "Sin sector"} / ${pt.workstation || "Sin puesto"}): ${ev.reasons.join(" ")}`
        );
      }
    }

    if (compliant.length > 0) {
      lines.push(
        `\nCUMPLEN con los valores de exposición diaria permitidos (${compliant.length} punto/s):`
      );
      for (const { pt, ev } of compliant) {
        lines.push(
          `- Punto ${pt.pointNumber} (${pt.sector || "Sin sector"} / ${pt.workstation || "Sin puesto"}): ${ev.reasons.join(" ")}`
        );
      }
    }

    if (peakExceeded.length > 0) {
      lines.push(
        `\nALERTA CRÍTICA: Se detectó superación del nivel pico ponderado C máximo de 140 dBC en ${peakExceeded.length} punto(s).`
      );
    } else {
      lines.push(
        `\nEn ninguno de los puestos evaluados se registró superación del nivel pico máximo permitido de 140 dBC.`
      );
    }

    onChange((prev) => ({ ...prev, conclusions: lines.join("\n") }));
  };

  const appendRecommendation = (text: string) => {
    onChange((prev) => {
      const current = prev.recommendations.trim();
      if (current.includes(text)) return prev;
      return {
        ...prev,
        recommendations: current ? `${current}\n• ${text}` : `• ${text}`,
      };
    });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Campo (41) Conclusiones */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-slate-700" />
              <h2 className="text-sm font-bold text-slate-900">
                Conclusiones <FieldHelpBadge fieldNumber={41} onAskAgent={onAskAgent} />
              </h2>
            </div>
            <button
              type="button"
              onClick={generateConclusionsDraft}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                entitlements.autoDraftConclusions
                  ? "bg-cyan-50 text-cyan-800 hover:bg-cyan-100"
                  : "bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100"
              }`}
            >
              {entitlements.autoDraftConclusions ? (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Generar borrador desde Grilla 1
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  Borrador automático
                  <span className="inline-flex items-center gap-0.5 rounded bg-amber-200 px-1 py-0.5 text-[9px] font-bold">
                    <Crown className="h-2.5 w-2.5" /> PRO
                  </span>
                </>
              )}
            </button>
          </div>
          <textarea
            rows={12}
            value={protocol.conclusions}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, conclusions: e.target.value }))
            }
            placeholder="Indicar las conclusiones a las que se arribó una vez analizados los resultados obtenidos en las mediciones..."
            className="flex-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
          />
        </section>

        {/* Campo (42) Recomendaciones */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900">
              Recomendaciones para adecuar el nivel de ruido{" "}
              <FieldHelpBadge fieldNumber={42} onAskAgent={onAskAgent} />
            </h2>
            <span className="text-[11px] text-slate-500">Hoja 3/3 · Grilla 2</span>
          </div>
          <textarea
            rows={12}
            value={protocol.recommendations}
            onChange={(e) =>
              onChange((prev) => ({ ...prev, recommendations: e.target.value }))
            }
            placeholder="Indicar las recomendaciones, siguiendo la jerarquía de la Guía Práctica N° 2 (1. Fuente, 2. Barreras, 3. Trabajador)..."
            className="flex-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
          />
        </section>
      </div>

      {/* Catálogo de recomendaciones extraído textualmente de la Guía Práctica N° 2 */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-900">
            Banco de Recomendaciones — Guía Práctica N° 2 S.R.T. (págs. 9 a 12)
          </h3>
          <p className="text-xs text-slate-500">
            Hacé clic en cualquier medida para agregarla directamente al campo (42). Jerarquía estricta: Fuente → Barreras → Trabajador.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {RECOMMENDATIONS_CATALOG.map((cat) => (
            <div
              key={cat.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
            >
              <div className="mb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-700">
                  {cat.sourceRef}
                </span>
                <h4 className="text-xs font-bold text-slate-900">{cat.title}</h4>
                <p className="text-[11px] text-slate-500">{cat.subtitle}</p>
              </div>
              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                {cat.items.map((item, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => appendRecommendation(item)}
                    className="group flex w-full items-start gap-2 rounded-lg border border-slate-200 bg-white p-2 text-left text-[11px] leading-snug text-slate-700 hover:border-cyan-400 hover:bg-cyan-50/50 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5 shrink-0 mt-0.5 text-cyan-700 group-hover:scale-110 transition-transform" />
                    <span>{item}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Datos del Profesional interviniente (pie de Hojas 1/3, 2/3 y 3/3) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3">
          <UserCheck className="h-4 w-4 text-slate-800" />
          <h3 className="text-sm font-bold text-slate-900">
            Firma, aclaración y registro del Profesional interviniente
          </h3>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Nombre y Apellido (Aclaración)
            </label>
            <input
              type="text"
              value={protocol.professional.fullName}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  professional: { ...prev.professional, fullName: e.target.value },
                }))
              }
              placeholder="Ej. Ing. / Lic. ..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Matrícula / Registro Profesional
            </label>
            <input
              type="text"
              value={protocol.professional.registrationNumber}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  professional: {
                    ...prev.professional,
                    registrationNumber: e.target.value,
                  },
                }))
              }
              placeholder="Ej. Mat. Prof. N° ..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Título / Cargo
            </label>
            <input
              type="text"
              value={protocol.professional.title}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  professional: { ...prev.professional, title: e.target.value },
                }))
              }
              placeholder="Responsable de Higiene y Seguridad"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
