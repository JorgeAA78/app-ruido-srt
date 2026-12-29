"use client";

import { useSubscription } from "@/features/subscription/SubscriptionContext";
import { BookOpen, Bot, Crown, Lock, ShieldCheck, Sparkles } from "lucide-react";

interface ProGateCardProps {
  compact?: boolean;
}

const PREVIEW_QUESTIONS = [
  "“¿Cuánto tiempo de validez tiene el Protocolo de Ruido Res. SRT 85/12?”",
  "“¿Cómo se proyecta una dosimetría cuando solo medí un ciclo o media jornada?”",
  "“¿Qué sustancias ototóxicas agravan el riesgo auditivo según la Guía Práctica N° 2?”",
];

export function ProGateCard({ compact = false }: ProGateCardProps) {
  const { openPricingModal } = useSubscription();

  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? "p-5" : "p-6 sm:p-10"
      } h-full bg-gradient-to-b from-slate-50 to-white`}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-950 text-amber-400 shadow-lg border border-slate-800">
        <Lock className="h-6 w-6" />
      </div>

      <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-900">
        <Crown className="h-3.5 w-3.5" />
        Exclusivo Suscriptores Plan Pro
      </span>

      <h3 className="mt-3 text-lg font-extrabold text-slate-900 max-w-md">
        Agente de IA Normativo Estricto (Solo Fuente Oficial)
      </h3>

      <p className="mt-2 max-w-md text-xs sm:text-sm leading-relaxed text-slate-600">
        El asistente con Inteligencia Artificial responde <strong>únicamente</strong> en base a la{" "}
        <strong>Resolución S.R.T. N° 85/12</strong>, su <strong>Instructivo (puntos 1–42)</strong> y
        la <strong>Guía Práctica N° 2</strong>, con citas verificables y bloqueo total fuera de fuente.
      </p>

      <div className="mt-5 w-full max-w-md rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left">
        <p className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-700">
          <Bot className="h-3.5 w-3.5 text-cyan-700" />
          Ejemplos de consultas habilitadas en Plan Pro:
        </p>
        <ul className="space-y-1.5 text-xs text-slate-600">
          {PREVIEW_QUESTIONS.map((q, i) => (
            <li key={i} className="flex items-start gap-2">
              <BookOpen className="h-3.5 w-3.5 shrink-0 mt-0.5 text-cyan-700" />
              <span>{q}</span>
            </li>
          ))}
        </ul>
      </div>

      <button
        type="button"
        onClick={() =>
          openPricingModal(
            "El Agente de IA Normativo Estricto está reservado para suscriptores del Plan Pro."
          )
        }
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-md hover:bg-cyan-700 transition-colors"
      >
        <Sparkles className="h-4 w-4 text-amber-400" />
        Ver Plan Pro y desbloquear Agente IA
      </button>

      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
        El cálculo de ruido y el protocolo básico siguen siendo gratuitos para siempre.
      </p>
    </div>
  );
}
