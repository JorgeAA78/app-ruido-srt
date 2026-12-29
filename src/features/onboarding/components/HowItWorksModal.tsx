"use client";

import { usePwa } from "@/features/pwa/components/PwaManager";
import { useSubscription } from "@/features/subscription/SubscriptionContext";
import {
  BookOpen,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Crown,
  Download,
  FileText,
  HelpCircle,
  Lock,
  Printer,
  ShieldCheck,
  Smartphone,
  Sparkles,
  WifiOff,
  X,
} from "lucide-react";

interface HowItWorksModalProps {
  open: boolean;
  onClose: () => void;
  onLoadExample: () => void;
  onOpenAgent: () => void;
}

const STEPS = [
  {
    step: "1",
    title: "Cargás los datos del relevamiento (Hoja 1/3)",
    description:
      "Completás establecimiento, instrumento (mín. Clase/Tipo 2 IRAM 4074 / IEC 804), fechas, horarios y condiciones. La app controla automáticamente la validez legal de 12 meses (Art. 2° Res. 85/12) y te da ayuda literal del Instructivo en cada campo (1) al (42).",
    icon: FileText,
  },
  {
    step: "2",
    title: "Ingresás las mediciones y calcula por vos (Hoja 2/3 · Grilla 1)",
    description:
      "Elegís LAeq único, Suma de Fracciones multi-período (C₁/T₁ + … + Cₙ/Tₙ), Dosimetría proyectada (por tiempo o ciclos) o Nivel Pico (LCpico). Aplica la Tabla de la Guía Práctica N° 2, ignora < 80 dBA, controla el límite absoluto de 140 dBC y define automáticamente Cumple (SI / NO).",
    icon: ClipboardCheck,
  },
  {
    step: "3",
    title: "Armás conclusiones y recomendaciones (Hoja 3/3 · Grilla 2)",
    description:
      "Redactás las conclusiones (o generás un borrador automático en Plan Pro) y sumás recomendaciones desde el banco de la Guía Práctica N° 2 ordenado por jerarquía: 1° Fuente → 2° Barreras → 3° Trabajador.",
    icon: Sparkles,
  },
  {
    step: "4",
    title: "Exportás el protocolo listo para firmar",
    description:
      "Imprimís o guardás el PDF Oficial de 3 hojas (con Memoria de Cálculos anexa para suma de fracciones) o descargás el Excel oficial (.xlsx) de 5 hojas en el Plan Pro.",
    icon: Printer,
  },
];

const FAQS = [
  {
    q: "¿Sirve para presentar ante ART o inspecciones?",
    a: "Sí. Respeta los 42 campos y las 3 hojas oficiales del Anexo de la Resolución S.R.T. N° 85/12, con espacio para firma, aclaración y registro del profesional interviniente.",
  },
  {
    q: "¿Qué criterio usa para valores intermedios como 87 dBA o 90 dBA?",
    a: "Por defecto aplica el criterio conservador de los ejemplos de la Guía Práctica N° 2 de la SRT (toma el escalón superior de la tabla: 87 dBA → 88 dBA = 4 h; 90 dBA → 91 dBA = 2 h). También podés alternar a la fórmula continua de tasa de intercambio 3 dB.",
  },
  {
    q: "¿Puedo usarla dentro de una planta sin señal de internet?",
    a: "Sí. Al instalarla como app (PWA) en tu celular, tablet o PC, los cálculos acústicos, la tabla de valores límite y el guardado local en tu dispositivo siguen funcionando incluso sin conexión.",
  },
  {
    q: "¿Qué diferencia al Agente de IA Pro de un chat genérico?",
    a: "Está restringido exclusivamente a las 4 fuentes oficiales cargadas (Res. SRT 85/12, Instructivo 1–42, Plantilla del Anexo y Guía Práctica N° 2). Incluye citas verificables y bloquea cualquier consulta fuera de ese material para evitar inventos.",
  },
];

export function HowItWorksModal({
  open,
  onClose,
  onLoadExample,
  onOpenAgent,
}: HowItWorksModalProps) {
  const { isPro, openPricingModal } = useSubscription();
  const { canInstall, isStandalone, triggerInstall } = usePwa();

  if (!open) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 p-0 sm:p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200">
        {/* Cabecera */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-950 px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
              <HelpCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                Guía Rápida · ¿Cómo funciona App Ruido Laboral?
              </h2>
              <p className="text-xs text-slate-300">
                Protocolo Oficial Res. S.R.T. N° 85/12 + Guía Práctica N° 2 S.R.T.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Cerrar guía rápida"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          {/* Paso a paso en 4 etapas */}
          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900">
                Cómo completar un estudio en 4 pasos
              </h3>
              <button
                type="button"
                onClick={() => {
                  onLoadExample();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-50 px-3 py-1.5 text-xs font-semibold text-cyan-800 hover:bg-cyan-100 border border-cyan-200 transition-colors"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Cargar ejemplo real de la Guía SRT
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">
                        {item.step}
                      </span>
                      <Icon className="h-4 w-4 shrink-0 text-cyan-700" />
                      <h4 className="text-xs font-bold text-slate-900 leading-snug">
                        {item.title}
                      </h4>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Bloque destacado: Agente de IA Normativo Estricto */}
          <section className="rounded-2xl border border-cyan-200 bg-gradient-to-r from-slate-950 to-slate-900 p-4 text-white">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3 max-w-xl">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
                  <Bot className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold">
                      Agente de IA Normativo Estricto (Solo Fuente Oficial)
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300 border border-amber-400/30">
                      <Crown className="h-3 w-3" /> Exclusivo Pro
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    Responde <strong>únicamente</strong> en base a la Resolución S.R.T. N° 85/12,
                    el Instructivo (puntos 1–42), el Anexo y la Guía Práctica N° 2 de la SRT.
                    Muestra citas literales verificables y bloquea consultas fuera de fuente.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (isPro) {
                    onOpenAgent();
                  } else {
                    openPricingModal(
                      "El Agente de IA Normativo Estricto es exclusivo para suscriptores Pro."
                    );
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400 transition-colors shrink-0"
              >
                {isPro ? <Bot className="h-4 w-4" /> : <Lock className="h-3.5 w-3.5" />}
                {isPro ? "Abrir Agente IA" : "Ver Plan Pro"}
              </button>
            </div>
          </section>

          {/* Comparativa rápida de las 4 membresías */}
          <section>
            <h3 className="mb-2.5 text-sm font-bold text-slate-900">
              Membresías disponibles (Gratuito · Por 1 Informe · Mensual · Anual)
            </h3>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>
                    <th className="px-3 py-2">Funcionalidad</th>
                    <th className="px-3 py-2 text-center">Gratuito ($0)</th>
                    <th className="px-3 py-2 text-center">Por 1 Informe ($10.000)</th>
                    <th className="px-3 py-2 text-center">Abono Mensual ($20.000) / Anual ($200.000)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="px-3 py-2">Protocolo Res. 85/12 + motor de cálculo completo</td>
                    <td className="px-3 py-2 text-center">Hasta 5 puntos</td>
                    <td className="px-3 py-2 text-center font-semibold text-cyan-800">Ilimitado</td>
                    <td className="px-3 py-2 text-center font-bold text-emerald-700">Ilimitado</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2">Tabla interactiva, dosimetría, ruido estable y PWA offline</td>
                    <td className="px-3 py-2 text-center">
                      <CheckCircle2 className="mx-auto h-4 w-4 text-emerald-600" />
                    </td>
                    <td className="px-3 py-2 text-center">
                      <CheckCircle2 className="mx-auto h-4 w-4 text-emerald-600" />
                    </td>
                    <td className="px-3 py-2 text-center">
                      <CheckCircle2 className="mx-auto h-4 w-4 text-emerald-600" />
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2">PDF Oficial de 3 hojas + Memoria de Cálculos</td>
                    <td className="px-3 py-2 text-center text-slate-500">Marca de agua precisohys</td>
                    <td className="px-3 py-2 text-center font-bold text-emerald-700">Limpio sin marca</td>
                    <td className="px-3 py-2 text-center font-bold text-emerald-700">Limpio sin marca</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2">Excel oficial (.xlsx 5 hojas), adjuntos y borrador automático</td>
                    <td className="px-3 py-2 text-center text-slate-400">—</td>
                    <td className="px-3 py-2 text-center font-bold text-emerald-700">Incluido</td>
                    <td className="px-3 py-2 text-center font-bold text-emerald-700">Incluido</td>
                  </tr>
                  <tr className="bg-amber-50/50">
                    <td className="px-3 py-2 font-semibold text-slate-900">
                      Agente de IA Normativo (con citas) + ayuda IA en los 42 campos
                    </td>
                    <td className="px-3 py-2 text-center text-slate-400">—</td>
                    <td className="px-3 py-2 text-center text-slate-400">—</td>
                    <td className="px-3 py-2 text-center font-bold text-amber-800">Exclusivo Abonos</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* Instalación PWA y Modo Offline */}
          <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 max-w-xl">
                <Smartphone className="h-5 w-5 shrink-0 mt-0.5 text-cyan-700" />
                <div>
                  <h3 className="text-xs font-bold text-slate-900">
                    Instalable en celular, tablet o PC (sin tiendas de apps)
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                    Tocá <strong>«Instalar App»</strong> en Chrome/Edge (o{" "}
                    <strong>Compartir → Agregar a pantalla de inicio</strong> en iPhone/iPad).
                    Queda con ícono propio y sigue calculando en planta{" "}
                    <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                      <WifiOff className="h-3 w-3" /> sin internet
                    </span>
                    .
                  </p>
                </div>
              </div>

              {!isStandalone && canInstall && (
                <button
                  type="button"
                  onClick={() => void triggerInstall()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Instalar App ahora
                </button>
              )}
            </div>
          </section>

          {/* Preguntas frecuentes */}
          <section>
            <h3 className="mb-2.5 text-sm font-bold text-slate-900">
              Preguntas frecuentes
            </h3>
            <div className="space-y-2.5">
              {FAQS.map((faq, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-white p-3.5"
                >
                  <p className="text-xs font-bold text-slate-900">{faq.q}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{faq.a}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Pie */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              Basado en Ley 19.587, Res. MTEySS 295/03 Anexo V, Res. S.R.T. N° 85/12 y Guía Práctica N° 2.
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Comenzar a usar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
