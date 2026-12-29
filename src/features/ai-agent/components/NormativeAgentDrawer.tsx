"use client";

import { useAuth } from "@/features/auth/AuthContext";
import { ProGateCard } from "@/features/subscription/components/ProGateCard";
import { useSubscription } from "@/features/subscription/SubscriptionContext";
import { AgentCitation, AgentResponsePayload } from "@/services/strictAiAgent";
import {
  BookOpen,
  Bot,
  ChevronDown,
  ChevronUp,
  Crown,
  Lock,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  inScope?: boolean;
  engineMode?: "gemini_estricto" | "documental_local_estricto";
  citations?: AgentCitation[];
  warning?: string;
}

interface NormativeAgentDrawerProps {
  mode: "drawer" | "panel";
  open?: boolean;
  onClose?: () => void;
  pendingPrompt?: { question: string; fieldNumber?: number; nonce: number } | null;
}

const SUGGESTED_QUESTIONS = [
  "¿Cuánto tiempo de validez tiene el Protocolo de Medición de Ruido?",
  "¿Qué instrumento exige la normativa como mínimo para medir ruido?",
  "¿Cómo se calcula la dosis proyectada con dosímetro y cuándo se usa?",
  "¿Cuál es el nivel pico máximo permitido en dBC?",
  "¿Qué agentes químicos potencian el daño auditivo combinados con ruido?",
  "¿Qué dice sobre tapones endoaurales vs. protectores de copa?",
  "Prueba fuera de fuente: ¿Cuál es la carga de fuego de un depósito de papel?",
];

const INDEXED_SOURCES = [
  "Resolución S.R.T. N° 85/12 (Artículos 1° al 6° y Considerandos)",
  "Instructivo Oficial del Protocolo de Ruido (Puntos 1 al 42)",
  "Plantilla Oficial Anexo Protocolo de Ruido (Hojas 1/3, 2/3 y 3/3)",
  "Guía Práctica N° 2 S.R.T. — El Ruido en el Ambiente Laboral (Págs. 1 a 12)",
];

export function NormativeAgentDrawer({
  mode,
  open = true,
  onClose,
  pendingPrompt,
}: NormativeAgentDrawerProps) {
  const { getAuthHeaders } = useAuth();
  const { isPro, openPricingModal } = useSubscription();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      inScope: true,
      content:
        "Hola. Soy el **Agente Normativo Estricto de Ruido Laboral**. Respondo **exclusivamente** en base a los 4 documentos oficiales cargados (Resolución S.R.T. N° 85/12, Instructivo puntos 1–42, Plantilla del Anexo y Guía Práctica N° 2 de la S.R.T.). Si me consultás algo que no esté en esas fuentes, te lo indicaré sin salir del material.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showSourcesInfo, setShowSourcesInfo] = useState(false);
  const [expandedCitations, setExpandedCitations] = useState<Record<string, boolean>>({});
  const scrollRef = useRef<HTMLDivElement>(null);

  const sendQuestion = async (questionText: string, fieldNumber?: number) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    if (!isPro) {
      openPricingModal(
        "El Agente de IA Normativo Estricto es exclusivo para suscriptores del Plan Pro."
      );
      return;
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ question: trimmed, contextFieldNumber: fieldNumber }),
      });
      const data = (await res.json()) as AgentResponsePayload & {
        error?: string;
        requiresUpgrade?: boolean;
      };

      if (res.status === 403 && data.requiresUpgrade) {
        openPricingModal(data.error);
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: "assistant",
            inScope: false,
            content:
              data.error ||
              "El Agente de IA Normativo es exclusivo para suscriptores Pro.",
          },
        ]);
      } else if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: "assistant",
            inScope: false,
            content: data.error || "Error al consultar el agente normativo.",
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content: data.answer,
            inScope: data.inScope,
            engineMode: data.engineMode,
            citations: data.citations,
            warning: data.warning,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          inScope: false,
          content: "No se pudo conectar con el servidor del agente normativo.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (pendingPrompt?.question && isPro) {
      void sendQuestion(pendingPrompt.question, pendingPrompt.fieldNumber);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt?.nonce]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading]);

  if (mode === "drawer" && !open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  const containerClasses =
    mode === "drawer"
      ? "fixed inset-0 sm:inset-y-0 sm:left-auto sm:right-0 z-50 flex w-full sm:max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl"
      : "flex h-[calc(100vh-14rem)] md:h-[74vh] min-h-[480px] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden";

  return (
    <aside className={containerClasses}>
      {/* Cabecera */}
      <div className="bg-slate-900 px-4 py-3.5 text-white">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-bold leading-tight">
                  Agente IA · Solo Fuente Oficial
                </h2>
                <span className="inline-flex items-center gap-0.5 rounded bg-amber-400/20 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-300 border border-amber-400/30">
                  <Crown className="h-2.5 w-2.5" />
                  PRO
                </span>
              </div>
              <p className="flex items-center gap-1 text-[11px] text-cyan-300">
                <Lock className="h-3 w-3" />
                Restringido a los 4 documentos compartidos
              </p>
            </div>
          </div>

          {mode === "drawer" && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 hover:text-white"
              aria-label="Cerrar panel del agente"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Acordeón de fuentes cerradas */}
        {isPro && (
          <>
            <button
              type="button"
              onClick={() => setShowSourcesInfo((v) => !v)}
              className="mt-2.5 flex w-full items-center justify-between rounded-lg bg-slate-800/80 px-2.5 py-1.5 text-[11px] text-slate-200 hover:bg-slate-800"
            >
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Ver las 4 fuentes autorizadas (base cerrada)
              </span>
              {showSourcesInfo ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {showSourcesInfo && (
              <ul className="mt-2 space-y-1 rounded-lg bg-slate-800 p-2.5 text-[11px] text-slate-200">
                {INDEXED_SOURCES.map((src, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <BookOpen className="h-3 w-3 shrink-0 mt-0.5 text-cyan-400" />
                    <span>{src}</span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>

      {/* Paywall exclusivo para usuarios no suscriptores */}
      {!isPro ? (
        <div className="flex-1 overflow-y-auto">
          <ProGateCard compact={mode === "drawer"} />
        </div>
      ) : (
        <>
          {/* Mensajes */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto bg-slate-50/70 p-4 space-y-3.5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm whitespace-pre-line ${
                    msg.role === "user"
                      ? "bg-slate-900 text-white rounded-br-sm"
                      : msg.inScope === false
                      ? "bg-amber-50 text-amber-950 border border-amber-200 rounded-bl-sm"
                      : "bg-white text-slate-800 border border-slate-200 rounded-bl-sm"
                  }`}
                >
                  {msg.content}

                  {msg.warning && (
                    <p className="mt-2 rounded-lg bg-amber-50 px-2 py-1 text-[11px] text-amber-800 border border-amber-200">
                      {msg.warning}
                    </p>
                  )}

                  {msg.role === "assistant" && msg.engineMode && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-1.5 text-[10px] text-slate-500">
                      <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-700">
                        <Sparkles className="h-2.5 w-2.5 text-cyan-700" />
                        {msg.engineMode === "gemini_estricto"
                          ? "Gemini API (Groundings Cerrados)"
                          : "Motor Documental Local Estricto"}
                      </span>
                      {msg.inScope === false && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-800">
                          Fuera de fuente (bloqueado)
                        </span>
                      )}
                    </div>
                  )}

                  {/* Citas verificables */}
                  {msg.citations && msg.citations.length > 0 && (
                    <div className="mt-2 border-t border-slate-100 pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedCitations((prev) => ({
                            ...prev,
                            [msg.id]: !prev[msg.id],
                          }))
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-800 hover:underline"
                      >
                        <BookOpen className="h-3 w-3" />
                        {expandedCitations[msg.id] ? "Ocultar" : "Ver"} {msg.citations.length}{" "}
                        cita(s) de fuente exacta
                      </button>

                      {expandedCitations[msg.id] && (
                        <div className="mt-2 space-y-2">
                          {msg.citations.map((cit) => (
                            <div
                              key={cit.id}
                              className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-[11px]"
                            >
                              <p className="font-bold text-slate-800">{cit.sourceDoc}</p>
                              <p className="text-[10px] font-semibold text-cyan-800">
                                {cit.reference} — {cit.section}
                              </p>
                              <p className="mt-1 text-slate-600 whitespace-pre-line">
                                {cit.excerpt}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-600" />
                Buscando estrictamente en los 4 documentos cargados...
              </div>
            )}
          </div>

          {/* Sugerencias rápidas */}
          <div className="border-t border-slate-200 bg-white px-3 py-2">
            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {SUGGESTED_QUESTIONS.map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => void sendQuestion(q)}
                  className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-cyan-400 hover:bg-cyan-50 hover:text-cyan-900 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3 pb-safe"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Consultá sobre Res. SRT 85/12, Instructivo o Guía Práctica N° 2..."
              className="flex-1 rounded-xl border border-slate-300 px-3 py-2.5 text-base sm:text-xs text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-700 text-white hover:bg-cyan-800 disabled:opacity-40 transition-colors"
              aria-label="Enviar consulta"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </>
      )}
    </aside>
  );
}
