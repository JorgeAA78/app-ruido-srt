"use client";

import { NOISE_LIMITS_TABLE, TABLE_FOOTNOTES } from "@/data/noiseLimitsTable";
import {
  calculateProjectedDose,
  evaluateStableNoise,
  lookupMaxPermittedDuration,
} from "@/services/noiseCalculations";
import { Activity, Calculator, CheckCircle2, Info, Table2, Volume2 } from "lucide-react";
import { useState } from "react";

export function QuickToolsPanel() {
  // 1) Consulta interactiva de tabla de valores límite
  const [testDba, setTestDba] = useState<number>(87);
  const lookup = lookupMaxPermittedDuration(testDba, "tabla_guia_srt");

  // 2) Calculadora de Proyección de Dosimetría (Guía Práctica N° 2, págs. 4-5)
  const [doseMode, setDoseMode] = useState<"proporcion_tiempo" | "por_ciclos">(
    "proporcion_tiempo"
  );
  const [measuredDose, setMeasuredDose] = useState<number>(42);
  const [measuredHours, setMeasuredHours] = useState<number>(3);
  const [totalHours, setTotalHours] = useState<number>(8);
  const [cyclesCount, setCyclesCount] = useState<number>(4);

  const doseProjection = calculateProjectedDose({
    mode: doseMode,
    measuredDosePercent: measuredDose,
    measurementDurationHours: measuredHours,
    totalExposureHours: totalHours,
    cyclesCount,
  });

  // 3) Verificador de ruido estable (intervalo <= 5 dB en ponderación S)
  const [readingsRaw, setReadingsRaw] = useState<string>("83.5, 85.0, 84.2, 86.1, 84.8");
  const parsedReadings = readingsRaw
    .split(/[\s,;]+/)
    .map((s) => Number(s.replace(",", ".")))
    .filter((n) => Number.isFinite(n));
  const stableEval = evaluateStableNoise(parsedReadings);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Herramienta 1: Buscador interactivo en Tabla Oficial de Valores Límite */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-700 text-white">
              <Table2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Tabla Oficial de Valores Límite para el Ruido
              </h2>
              <p className="text-xs text-slate-500">
                Guía Práctica N° 2 S.R.T. (pág. 5) · Anexo V Res. MTEySS 295/03
              </p>
            </div>
          </div>

          <div className="mb-4 rounded-xl border border-cyan-200 bg-cyan-50/70 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <label className="block text-xs font-semibold text-cyan-950">
                  Ingresá un nivel sonoro medido (LAeq en dBA):
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    type="number"
                    step="0.5"
                    min="40"
                    max="145"
                    value={testDba}
                    onChange={(e) => setTestDba(Number(e.target.value))}
                    className="w-24 rounded-lg border border-cyan-300 bg-white px-2.5 py-1.5 text-sm font-bold text-slate-900"
                  />
                  <span className="text-xs font-semibold text-cyan-900">dBA</span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-semibold uppercase text-cyan-800">
                  Máximo diario permitido (criterio Guía SRT)
                </p>
                <p className="text-lg font-extrabold text-slate-900">
                  {lookup.matchedTableLabel}
                </p>
              </div>
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-900 text-white">
                <tr>
                  <th className="px-3 py-2">Unidad</th>
                  <th className="px-3 py-2">Duración por día</th>
                  <th className="px-3 py-2 text-right">Nivel (dBA*)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {NOISE_LIMITS_TABLE.map((row) => {
                  const isMatched = lookup.matchedTableDba === row.dba && !lookup.belowThreshold80;
                  return (
                    <tr
                      key={row.dba}
                      className={
                        isMatched
                          ? "bg-cyan-100 font-bold text-cyan-950"
                          : "hover:bg-slate-50 text-slate-700"
                      }
                    >
                      <td className="px-3 py-1.5">{row.unit}</td>
                      <td className="px-3 py-1.5">{row.durationDisplay}</td>
                      <td className="px-3 py-1.5 text-right font-mono">{row.dba} dBA</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-3 space-y-1 text-[11px] text-slate-600">
            <p>{TABLE_FOOTNOTES.peakNote}</p>
            <p>{TABLE_FOOTNOTES.measurementNote}</p>
            <p>{TABLE_FOOTNOTES.deltaNote}</p>
          </div>
        </section>

        {/* Columna derecha: Proyección de Dosimetría + Ruido Estable + Decibeles */}
        <div className="space-y-6">
          {/* Herramienta 2: Proyección de Dosis de Ruido */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
                <Calculator className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Calculadora de Dosis Proyectada (Dosimetría)
                </h2>
                <p className="text-xs text-slate-500">
                  Guía Práctica N° 2 S.R.T. (págs. 4 y 5) · Criterio 85 dBA / 8 h · Tasa 3 dB
                </p>
              </div>
            </div>

            <div className="mb-3 flex gap-2">
              <button
                type="button"
                onClick={() => setDoseMode("proporcion_tiempo")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  doseMode === "proporcion_tiempo"
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                Por proporción de tiempo
              </button>
              <button
                type="button"
                onClick={() => setDoseMode("por_ciclos")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  doseMode === "por_ciclos"
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                Por cantidad de ciclos
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                  Dosis medida (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={measuredDose}
                  onChange={(e) => setMeasuredDose(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm font-semibold"
                />
              </div>

              {doseMode === "proporcion_tiempo" ? (
                <>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Tiempo de medición (h)
                    </label>
                    <input
                      type="number"
                      step="0.25"
                      value={measuredHours}
                      onChange={(e) => setMeasuredHours(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                      Tiempo total exposición (h)
                    </label>
                    <input
                      type="number"
                      step="0.25"
                      value={totalHours}
                      onChange={(e) => setTotalHours(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                    />
                  </div>
                </>
              ) : (
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Cantidad de ciclos típicos en la jornada laboral
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    value={cyclesCount}
                    onChange={(e) => setCyclesCount(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                  />
                </div>
              )}
            </div>

            {doseProjection.projectedPercent !== null && (
              <div
                className={`mt-3 rounded-xl border p-3 text-xs ${
                  doseProjection.projectedPercent <= 100
                    ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                    : "border-red-200 bg-red-50 text-red-950"
                }`}
              >
                <p className="font-mono">{doseProjection.formulaText}</p>
                <p className="mt-1 font-bold">
                  Resultado:{" "}
                  {doseProjection.projectedPercent <= 100
                    ? "CUMPLE (≤ 100%)"
                    : "NO CUMPLE (> 100%)"}
                </p>
              </div>
            )}
          </section>

          {/* Herramienta 3: Verificador de Ruido Estable */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white">
                <Activity className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Verificador de Ruido Estable (Ponderación S / lenta)
                </h2>
                <p className="text-xs text-slate-500">
                  Guía Práctica N° 2 S.R.T. (pág. 6): margen total ≤ 5 dB → media aritmética = LAeq
                </p>
              </div>
            </div>

            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Lecturas registradas en dBA (separadas por coma o espacio):
            </label>
            <input
              type="text"
              value={readingsRaw}
              onChange={(e) => setReadingsRaw(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
            />

            {stableEval.valid && (
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg bg-slate-50 p-2 border border-slate-200">
                  <span className="text-slate-500 block">Margen (Máx - Mín)</span>
                  <strong className="text-sm text-slate-900">{stableEval.rangeDb} dB</strong>
                </div>
                <div className="rounded-lg bg-slate-50 p-2 border border-slate-200">
                  <span className="text-slate-500 block">Media aritmética</span>
                  <strong className="text-sm text-slate-900">
                    {stableEval.arithmeticMeanDba} dBA
                  </strong>
                </div>
                <div
                  className={`rounded-lg p-2 border ${
                    stableEval.isStable
                      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                      : "bg-amber-50 border-amber-200 text-amber-900"
                  }`}
                >
                  <span className="block opacity-80">Condición</span>
                  <strong className="text-sm">
                    {stableEval.isStable ? "Ruido Estable" : "Fluctuante (>5 dB)"}
                  </strong>
                </div>
              </div>
            )}
          </section>

          {/* Tarjeta de referencia física de la Guía Práctica N° 2 */}
          <section className="rounded-2xl border border-slate-200 bg-slate-900 p-5 text-white shadow-sm">
            <div className="mb-2 flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-cyan-400" />
              <h3 className="text-sm font-bold">
                Conceptos Clave — Guía Práctica N° 2 S.R.T.
              </h3>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-200">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5 text-cyan-400" />
                <span>
                  <strong>+3 dBA</strong> duplica la energía sonora (prácticamente imperceptible);{" "}
                  <strong>-3 dBA</strong> reduce la energía a la mitad.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5 text-cyan-400" />
                <span>
                  <strong>+10 dBA</strong> aumenta 10 veces la energía sonora y el oído humano lo
                  percibe como una <strong>duplicación de la sonoridad</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-cyan-400" />
                <span>
                  <strong>Margen audible humano:</strong> 20 Hz a 20.000 Hz (&lt;20 Hz infrasonido,
                  &gt;20.000 Hz ultrasonido). Presión percibida: 20 µPa a 100 Pa.
                </span>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
