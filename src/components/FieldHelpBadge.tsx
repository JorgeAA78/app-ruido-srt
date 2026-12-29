"use client";

import { getInstructivoByNumber } from "@/data/instructivoFields";
import { useSubscription } from "@/features/subscription/SubscriptionContext";
import { Crown, HelpCircle, Lock, Sparkles, X } from "lucide-react";
import { useState } from "react";

interface FieldHelpBadgeProps {
  fieldNumber: number;
  onAskAgent?: (question: string, fieldNumber: number) => void;
}

export function FieldHelpBadge({ fieldNumber, onAskAgent }: FieldHelpBadgeProps) {
  const [open, setOpen] = useState(false);
  const { isPro, openPricingModal } = useSubscription();
  const item = getInstructivoByNumber(fieldNumber);

  if (!item) return null;

  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title={`Ver Instructivo Res. SRT 85/12 — Punto (${fieldNumber})`}
        className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-cyan-100 hover:text-cyan-900 transition-colors border border-slate-200"
      >
        <span>({fieldNumber})</span>
        <HelpCircle className="h-3 w-3 text-cyan-700" />
      </button>

      {open && (
        <div className="fixed inset-x-4 bottom-24 z-50 sm:absolute sm:inset-auto sm:left-0 sm:top-full sm:mt-1.5 sm:w-80 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xl text-left">
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-700">
                Instructivo Res. S.R.T. N° 85/12 · Punto {item.number}
              </span>
              <h4 className="text-xs font-semibold text-slate-900">{item.label}</h4>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Cerrar ayuda"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="text-xs leading-relaxed text-slate-600">{item.instruction}</p>
          {onAskAgent && (
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                if (!isPro) {
                  openPricingModal(
                    `Las consultas contextuales con IA sobre el punto (${item.number}) del Instructivo son exclusivas para suscriptores Pro.`
                  );
                  return;
                }
                onAskAgent(
                  `¿Cómo debo completar el punto ${item.number} (${item.label}) del protocolo de ruido?`,
                  item.number
                );
              }}
              className={`mt-2.5 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                isPro
                  ? "bg-cyan-50 text-cyan-800 hover:bg-cyan-100"
                  : "bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100"
              }`}
            >
              {isPro ? (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Consultar al Agente IA
                </>
              ) : (
                <>
                  <Lock className="h-3 w-3" />
                  Consultar al Agente IA
                  <span className="inline-flex items-center gap-0.5 rounded bg-amber-200/80 px-1 py-0.5 text-[9px] font-bold">
                    <Crown className="h-2.5 w-2.5" /> PRO
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      )}
    </span>
  );
}
