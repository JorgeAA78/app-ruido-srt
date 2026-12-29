"use client";

import { FieldHelpBadge } from "@/components/FieldHelpBadge";
import {
  CalculationCriterion,
  DosimetryProjectionMode,
  MeasurementMethod,
  MeasurementPoint,
  NoiseCharacteristic,
  NoisePeriod,
  NoiseProtocol,
  WorkstationType,
} from "@/features/protocol/types";
import { useSubscription } from "@/features/subscription/SubscriptionContext";
import {
  createEmptyMeasurementPoint,
  evaluateMeasurementPoint,
  roundNumber,
} from "@/services/noiseCalculations";
import {
  AlertTriangle,
  Calculator,
  CheckCircle2,
  Copy,
  Crown,
  Plus,
  Trash2,
  XCircle,
} from "lucide-react";

interface Sheet2Grilla1Props {
  protocol: NoiseProtocol;
  onChange: (updater: (prev: NoiseProtocol) => NoiseProtocol) => void;
  onAskAgent: (question: string, fieldNumber?: number) => void;
}

export function Sheet2Grilla1({ protocol, onChange, onAskAgent }: Sheet2Grilla1Props) {
  const { entitlements, openPricingModal } = useSubscription();
  const evaluations = protocol.measurements.map((pt) =>
    evaluateMeasurementPoint(pt, protocol.criterion)
  );

  const totalPoints = protocol.measurements.length;
  const maxFreePoints = entitlements.maxPointsPerProtocol;
  const atPointLimit = maxFreePoints !== null && totalPoints >= maxFreePoints;
  const compliantCount = evaluations.filter((e) => e.complies === "SI").length;
  const nonCompliantCount = evaluations.filter((e) => e.complies === "NO").length;
  const pendingCount = evaluations.filter((e) => e.complies === "PENDIENTE").length;

  const updatePoint = (
    pointId: string,
    updater: (point: MeasurementPoint) => MeasurementPoint
  ) => {
    onChange((prev) => ({
      ...prev,
      measurements: prev.measurements.map((pt) => (pt.id === pointId ? updater(pt) : pt)),
    }));
  };

  const addPoint = () => {
    if (atPointLimit) {
      openPricingModal(
        `El Plan Gratuito permite hasta ${maxFreePoints} puntos de medición por protocolo. Suscribite al Plan Pro para cargar puntos ilimitados.`
      );
      return;
    }
    onChange((prev) => ({
      ...prev,
      measurements: [
        ...prev.measurements,
        createEmptyMeasurementPoint(prev.measurements.length + 1),
      ],
    }));
  };

  const duplicatePoint = (pt: MeasurementPoint) => {
    if (atPointLimit) {
      openPricingModal(
        `El Plan Gratuito permite hasta ${maxFreePoints} puntos de medición por protocolo. Suscribite al Plan Pro para cargar puntos ilimitados.`
      );
      return;
    }
    onChange((prev) => ({
      ...prev,
      measurements: [
        ...prev.measurements,
        {
          ...pt,
          id: `pt-${Date.now()}`,
          pointNumber: String(prev.measurements.length + 1),
          periods: pt.periods.map((p, idx) => ({ ...p, id: `per-${Date.now()}-${idx}` })),
        },
      ],
    }));
  };

  const removePoint = (pointId: string) => {
    onChange((prev) => ({
      ...prev,
      measurements: prev.measurements.filter((pt) => pt.id !== pointId),
    }));
  };

  const addPeriod = (pointId: string) => {
    updatePoint(pointId, (pt) => ({
      ...pt,
      periods: [
        ...pt.periods,
        {
          id: `per-${Date.now()}`,
          label: `Período ${pt.periods.length + 1}`,
          exposureDuration: 1,
          durationUnit: "horas",
          laeqDba: 85,
          integrationTime: "15 min",
        },
      ],
    }));
  };

  const updatePeriod = (
    pointId: string,
    periodId: string,
    patch: Partial<NoisePeriod>
  ) => {
    updatePoint(pointId, (pt) => ({
      ...pt,
      periods: pt.periods.map((p) => (p.id === periodId ? { ...p, ...patch } : p)),
    }));
  };

  const removePeriod = (pointId: string, periodId: string) => {
    updatePoint(pointId, (pt) => ({
      ...pt,
      periods: pt.periods.filter((p) => p.id !== periodId),
    }));
  };

  return (
    <div className="space-y-6">
      {/* KPI Resumen + Selector de Criterio */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Puntos evaluados
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">{totalPoints}</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
            Cumplen (SI)
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-800">{compliantCount}</p>
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50/70 p-3.5 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-red-700">
            No Cumplen (NO)
          </p>
          <p className="mt-1 text-2xl font-bold text-red-800">{nonCompliantCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Pendientes
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-700">{pendingCount}</p>
        </div>
        <div className="col-span-2 lg:col-span-1 rounded-xl border border-cyan-200 bg-cyan-50/60 p-3 shadow-sm">
          <label className="block text-[11px] font-bold uppercase tracking-wide text-cyan-900 mb-1">
            Criterio de tabla
          </label>
          <select
            value={protocol.criterion}
            onChange={(e) =>
              onChange((prev) => ({
                ...prev,
                criterion: e.target.value as CalculationCriterion,
              }))
            }
            className="w-full rounded-lg border border-cyan-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-800 focus:border-cyan-600 focus:outline-none"
          >
            <option value="tabla_guia_srt">Tabla Guía SRT (escalón conservador)</option>
            <option value="formula_3db">Fórmula continua 3 dB (85 dBA / 8 h)</option>
          </select>
        </div>
      </div>

      {/* Encabezado de Grilla 1 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Hoja 2/3 · Grilla 1 — Datos de la Medición y Cálculo Automático
          </h2>
          <p className="text-xs text-slate-500">
            Se computan exposiciones ≥ 80 dBA. Límite absoluto de pico ponderado C: 140 dBC.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {maxFreePoints !== null && (
            <span className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 border border-slate-200">
              {totalPoints} / {maxFreePoints} puntos (Gratis)
            </span>
          )}
          <button
            type="button"
            onClick={addPoint}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold shadow-sm transition-colors ${
              atPointLimit
                ? "bg-amber-500 text-slate-950 hover:bg-amber-400"
                : "bg-cyan-700 text-white hover:bg-cyan-800"
            }`}
          >
            {atPointLimit ? <Crown className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            {atPointLimit ? "Desbloquear puntos ilimitados (Pro)" : "Agregar punto de medición"}
          </button>
        </div>
      </div>

      {/* Tarjetas por Punto de Medición */}
      <div className="space-y-4">
        {protocol.measurements.map((pt, idx) => {
          const evalRes = evaluations[idx];
          const badgeStyles =
            evalRes.complies === "SI"
              ? "bg-emerald-100 text-emerald-900 border-emerald-300"
              : evalRes.complies === "NO"
              ? "bg-red-100 text-red-900 border-red-300"
              : "bg-slate-100 text-slate-700 border-slate-300";

          return (
            <article
              key={pt.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
            >
              {/* Barra superior de la tarjeta */}
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg bg-slate-900 px-2 text-xs font-bold text-white">
                    #{pt.pointNumber || idx + 1}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {pt.sector || "Sector sin definir"}{" "}
                      <span className="font-normal text-slate-500">
                        · {pt.workstation || "Puesto sin especificar"}
                      </span>
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${badgeStyles}`}
                  >
                    {evalRes.complies === "SI" && <CheckCircle2 className="h-3.5 w-3.5" />}
                    {evalRes.complies === "NO" && <XCircle className="h-3.5 w-3.5" />}
                    Campo (33) Cumple: {evalRes.complies}
                  </span>
                  <button
                    type="button"
                    onClick={() => duplicatePoint(pt)}
                    title="Duplicar punto"
                    className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  {protocol.measurements.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removePoint(pt.id)}
                      title="Eliminar punto"
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Identificación del punto (23) - (28) */}
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-6">
                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                    <FieldHelpBadge fieldNumber={23} onAskAgent={onAskAgent} />
                    Punto N°
                  </label>
                  <input
                    type="text"
                    value={pt.pointNumber}
                    onChange={(e) =>
                      updatePoint(pt.id, (p) => ({ ...p, pointNumber: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                    <FieldHelpBadge fieldNumber={24} onAskAgent={onAskAgent} />
                    Sector
                  </label>
                  <input
                    type="text"
                    value={pt.sector}
                    onChange={(e) =>
                      updatePoint(pt.id, (p) => ({ ...p, sector: e.target.value }))
                    }
                    placeholder="Ej. Mecanizado, Carpintería, Logística"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                    <FieldHelpBadge fieldNumber={25} onAskAgent={onAskAgent} />
                    Puesto de trabajo
                  </label>
                  <input
                    type="text"
                    value={pt.workstation}
                    onChange={(e) =>
                      updatePoint(pt.id, (p) => ({ ...p, workstation: e.target.value }))
                    }
                    placeholder="Lugar físico o denominación del puesto"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Tipo de puesto
                  </label>
                  <select
                    value={pt.workstationType}
                    onChange={(e) => {
                      const nextType = e.target.value as WorkstationType;
                      updatePoint(pt.id, (p) => ({
                        ...p,
                        workstationType: nextType,
                        measurementMethod:
                          nextType === "puesto_movil" ? "dosimetria" : p.measurementMethod,
                      }));
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                  >
                    <option value="puesto">Puesto fijo</option>
                    <option value="puesto_tipo">Puesto tipo</option>
                    <option value="puesto_movil">Puesto móvil (dosimetría)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                    <FieldHelpBadge fieldNumber={26} onAskAgent={onAskAgent} />
                    Exposición Te (h)
                  </label>
                  <input
                    type="number"
                    step="0.25"
                    min="0"
                    max="24"
                    value={pt.exposureHoursTe ?? ""}
                    onChange={(e) =>
                      updatePoint(pt.id, (p) => ({
                        ...p,
                        exposureHoursTe: e.target.value === "" ? null : Number(e.target.value),
                      }))
                    }
                    placeholder="Ej. 8"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                    <FieldHelpBadge fieldNumber={27} onAskAgent={onAskAgent} />
                    Tiempo de integración (medición)
                  </label>
                  <input
                    type="text"
                    value={pt.integrationTime}
                    onChange={(e) =>
                      updatePoint(pt.id, (p) => ({ ...p, integrationTime: e.target.value }))
                    }
                    placeholder="Ej. 15 min, 30 min, 4 horas"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                    <FieldHelpBadge fieldNumber={28} onAskAgent={onAskAgent} />
                    Características del ruido
                  </label>
                  <select
                    value={pt.noiseCharacteristic}
                    onChange={(e) =>
                      updatePoint(pt.id, (p) => ({
                        ...p,
                        noiseCharacteristic: e.target.value as NoiseCharacteristic,
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                  >
                    <option value="continuo">Continuo</option>
                    <option value="intermitente">Intermitente</option>
                    <option value="impulso_impacto">De impulso o de impacto</option>
                    <option value="continuo_e_impulso">Continuo + Impulso/Impacto</option>
                    <option value="intermitente_e_impulso">Intermitente + Impulso/Impacto</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-700">
                    <FieldHelpBadge fieldNumber={29} onAskAgent={onAskAgent} />
                    LCpico (dBC)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={pt.lcPeakDbc ?? ""}
                    onChange={(e) =>
                      updatePoint(pt.id, (p) => ({
                        ...p,
                        lcPeakDbc: e.target.value === "" ? null : Number(e.target.value),
                      }))
                    }
                    placeholder="Máx 140"
                    className={`w-full rounded-lg border px-2.5 py-1.5 text-sm focus:outline-none ${
                      evalRes.peakComplies === false
                        ? "border-red-400 bg-red-50 text-red-900 font-semibold"
                        : "border-slate-300 text-slate-900 focus:border-cyan-600"
                    }`}
                  />
                </div>
              </div>

              {/* Selector de método de cálculo campos (30) / (31) / (32) */}
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <Calculator className="h-4 w-4 text-cyan-700" />
                    Método de evaluación — Sonido Continuo / Intermitente (campos 30, 31 y 32)
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: "laeq_unico", label: "(30) LAeq,Te único" },
                        { id: "suma_fracciones", label: "(31) Suma de fracciones" },
                        { id: "dosimetria", label: "(32) Dosimetría (%)" },
                        { id: "solo_impulso", label: "Solo LCpico (29)" },
                      ] as Array<{ id: MeasurementMethod; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          updatePoint(pt.id, (p) => ({ ...p, measurementMethod: opt.id }))
                        }
                        className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                          pt.measurementMethod === opt.id
                            ? "bg-slate-900 text-white"
                            : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* MODO 1: LAeq único */}
                {pt.measurementMethod === "laeq_unico" && (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3 items-end">
                    <div>
                      <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <FieldHelpBadge fieldNumber={30} onAskAgent={onAskAgent} />
                        Nivel integrado LAeq,Te (dBA)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={pt.laeqDba ?? ""}
                        onChange={(e) =>
                          updatePoint(pt.id, (p) => ({
                            ...p,
                            laeqDba: e.target.value === "" ? null : Number(e.target.value),
                          }))
                        }
                        placeholder="Ej. 85.0 o 90.0"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 focus:border-cyan-600 focus:outline-none"
                      />
                    </div>
                    <div className="md:col-span-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs">
                      <p className="text-slate-500">Tiempo máximo permitido según tabla:</p>
                      <p className="mt-0.5 text-sm font-bold text-slate-900">
                        {evalRes.matchedTableLabel}
                      </p>
                    </div>
                  </div>
                )}

                {/* MODO 2: Suma de fracciones (campo 31) */}
                {pt.measurementMethod === "suma_fracciones" && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pt.stableAtLeast3s}
                          onChange={(e) =>
                            updatePoint(pt.id, (p) => ({
                              ...p,
                              stableAtLeast3s: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 rounded border-slate-300 text-cyan-700"
                        />
                        <span>
                          Sonidos con niveles estables de por lo menos 3 segundos{" "}
                          <FieldHelpBadge fieldNumber={31} onAskAgent={onAskAgent} />
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => addPeriod(pt.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Agregar período
                      </button>
                    </div>

                    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-100 text-slate-700">
                          <tr>
                            <th className="px-2.5 py-2">Período / Tarea</th>
                            <th className="px-2.5 py-2">Duración (C)</th>
                            <th className="px-2.5 py-2">Unidad</th>
                            <th className="px-2.5 py-2">T. Integración</th>
                            <th className="px-2.5 py-2">LAeq (dBA)</th>
                            <th className="px-2.5 py-2">T máx (Tabla)</th>
                            <th className="px-2.5 py-2">Fracción C/T</th>
                            <th className="px-2 py-2"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {pt.periods.map((per) => {
                            const pe = evalRes.periodEvaluations.find(
                              (x) => x.periodId === per.id
                            );
                            return (
                              <tr key={per.id}>
                                <td className="px-2 py-1.5">
                                  <input
                                    type="text"
                                    value={per.label}
                                    onChange={(e) =>
                                      updatePeriod(pt.id, per.id, { label: e.target.value })
                                    }
                                    className="w-36 rounded border border-slate-200 px-2 py-1 text-xs"
                                  />
                                </td>
                                <td className="px-2 py-1.5">
                                  <input
                                    type="number"
                                    step="0.25"
                                    min="0"
                                    value={per.exposureDuration}
                                    onChange={(e) =>
                                      updatePeriod(pt.id, per.id, {
                                        exposureDuration: Number(e.target.value),
                                      })
                                    }
                                    className="w-20 rounded border border-slate-200 px-2 py-1 text-xs"
                                  />
                                </td>
                                <td className="px-2 py-1.5">
                                  <select
                                    value={per.durationUnit}
                                    onChange={(e) =>
                                      updatePeriod(pt.id, per.id, {
                                        durationUnit: e.target.value as "horas" | "minutos",
                                      })
                                    }
                                    className="rounded border border-slate-200 bg-white px-2 py-1 text-xs"
                                  >
                                    <option value="horas">Horas</option>
                                    <option value="minutos">Minutos</option>
                                  </select>
                                </td>
                                <td className="px-2 py-1.5">
                                  <input
                                    type="text"
                                    value={per.integrationTime}
                                    onChange={(e) =>
                                      updatePeriod(pt.id, per.id, {
                                        integrationTime: e.target.value,
                                      })
                                    }
                                    className="w-20 rounded border border-slate-200 px-2 py-1 text-xs"
                                  />
                                </td>
                                <td className="px-2 py-1.5">
                                  <input
                                    type="number"
                                    step="0.1"
                                    value={per.laeqDba}
                                    onChange={(e) =>
                                      updatePeriod(pt.id, per.id, {
                                        laeqDba: Number(e.target.value),
                                      })
                                    }
                                    className="w-20 rounded border border-slate-200 px-2 py-1 text-xs font-semibold"
                                  />
                                </td>
                                <td className="px-2.5 py-1.5 text-slate-600">
                                  {pe?.matchedTableLabel ?? "-"}
                                </td>
                                <td className="px-2.5 py-1.5 font-mono font-semibold text-slate-900">
                                  {pe?.fraction !== null && pe?.fraction !== undefined
                                    ? roundNumber(pe.fraction, 3)
                                    : pe?.formulaPiece ?? "-"}
                                </td>
                                <td className="px-2 py-1.5">
                                  {pt.periods.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => removePeriod(pt.id, per.id)}
                                      className="text-slate-400 hover:text-red-600"
                                      title="Eliminar período"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-900 px-3.5 py-2.5 text-xs text-white">
                      <div>
                        <span className="text-slate-400">Fórmula adjunta (C₁/T₁ + … + Cₙ/Tₙ): </span>
                        <span className="font-mono font-semibold">
                          {evalRes.fractionFormulaText || "Completá los períodos"}
                        </span>
                      </div>
                      <span
                        className={`rounded-md px-2 py-0.5 font-bold ${
                          evalRes.continuousComplies === true
                            ? "bg-emerald-500/20 text-emerald-300"
                            : evalRes.continuousComplies === false
                            ? "bg-red-500/20 text-red-300"
                            : "bg-slate-700 text-slate-300"
                        }`}
                      >
                        Suma: {evalRes.fractionSum ?? "-"} (Límite ≤ 1)
                      </span>
                    </div>
                  </div>
                )}

                {/* MODO 3: Dosimetría (campo 32) */}
                {pt.measurementMethod === "dosimetria" && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                      <FieldHelpBadge fieldNumber={32} onAskAgent={onAskAgent} />
                      <span>
                        Dosímetro fijado en índice de conversión <strong>3 dB</strong> y criterio{" "}
                        <strong>85 dBA / 8 horas</strong> (límite ≤ 100%).
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                          Tipo de proyección
                        </label>
                        <select
                          value={pt.dosimetry.projectionMode}
                          onChange={(e) =>
                            updatePoint(pt.id, (p) => ({
                              ...p,
                              dosimetry: {
                                ...p.dosimetry,
                                projectionMode: e.target.value as DosimetryProjectionMode,
                              },
                            }))
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                        >
                          <option value="jornada_completa">Jornada completa medida</option>
                          <option value="proporcion_tiempo">Proyectar por tiempo</option>
                          <option value="por_ciclos">Proyectar por N° de ciclos</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                          Dosis medida (%)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          value={pt.dosimetry.measuredDosePercent ?? ""}
                          onChange={(e) =>
                            updatePoint(pt.id, (p) => ({
                              ...p,
                              dosimetry: {
                                ...p.dosimetry,
                                measuredDosePercent:
                                  e.target.value === "" ? null : Number(e.target.value),
                              },
                            }))
                          }
                          placeholder="Ej. 45"
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                        />
                      </div>

                      {pt.dosimetry.projectionMode === "proporcion_tiempo" && (
                        <>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                              Tiempo medido (h)
                            </label>
                            <input
                              type="number"
                              step="0.25"
                              min="0.05"
                              value={pt.dosimetry.measurementDurationHours ?? ""}
                              onChange={(e) =>
                                updatePoint(pt.id, (p) => ({
                                  ...p,
                                  dosimetry: {
                                    ...p.dosimetry,
                                    measurementDurationHours:
                                      e.target.value === "" ? null : Number(e.target.value),
                                  },
                                }))
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                              Tiempo total exposición (h)
                            </label>
                            <input
                              type="number"
                              step="0.25"
                              min="0.05"
                              value={pt.dosimetry.totalExposureHours ?? pt.exposureHoursTe ?? ""}
                              onChange={(e) =>
                                updatePoint(pt.id, (p) => ({
                                  ...p,
                                  dosimetry: {
                                    ...p.dosimetry,
                                    totalExposureHours:
                                      e.target.value === "" ? null : Number(e.target.value),
                                  },
                                }))
                              }
                              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                            />
                          </div>
                        </>
                      )}

                      {pt.dosimetry.projectionMode === "por_ciclos" && (
                        <div>
                          <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                            Cantidad de ciclos en la jornada
                          </label>
                          <input
                            type="number"
                            step="1"
                            min="1"
                            value={pt.dosimetry.cyclesCount ?? ""}
                            onChange={(e) =>
                              updatePoint(pt.id, (p) => ({
                                ...p,
                                dosimetry: {
                                  ...p.dosimetry,
                                  cyclesCount:
                                    e.target.value === "" ? null : Number(e.target.value),
                                },
                              }))
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      )}
                    </div>

                    {evalRes.projectedDosePercent !== null && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs text-white">
                        <span className="font-mono">{evalRes.doseProjectionFormulaText}</span>
                        <span className="font-bold">
                          Dosis Proyectada: {evalRes.projectedDosePercent}% (Límite ≤ 100%)
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {pt.measurementMethod === "solo_impulso" && (
                  <p className="text-xs text-slate-600">
                    Evaluación exclusiva por nivel pico ponderado C en el campo (29). Límite absoluto: 140 dBC.
                  </p>
                )}
              </div>

              {/* Resumen de evaluación + Advertencias normativas */}
              {(evalRes.reasons.length > 0 || evalRes.warnings.length > 0) && (
                <div className="mt-3 space-y-1.5">
                  {evalRes.reasons.map((r, i) => (
                    <p key={i} className="text-xs text-slate-700">
                      • {r}
                    </p>
                  ))}
                  {evalRes.warnings.map((w, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900"
                    >
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-600" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Campo (34) Información adicional */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <label className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-slate-700">
          <FieldHelpBadge fieldNumber={34} onAskAgent={onAskAgent} />
          Información adicional (pie de Grilla 1)
        </label>
        <textarea
          rows={3}
          value={protocol.additionalInfo}
          onChange={(e) =>
            onChange((prev) => ({ ...prev, additionalInfo: e.target.value }))
          }
          placeholder="Observaciones relevantes sobre el relevamiento, guardavientos, calibración en campo, adjunto de cálculos de fracciones..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
        />
      </section>
    </div>
  );
}
