"use client";

import { AppFooter } from "@/components/AppFooter";
import { NormativeAgentDrawer } from "@/features/ai-agent/components/NormativeAgentDrawer";
import { useAuth } from "@/features/auth/AuthContext";
import { QuickToolsPanel } from "@/features/calculator/components/QuickToolsPanel";
import { HowItWorksModal } from "@/features/onboarding/components/HowItWorksModal";
import {
  ExportFormat,
  ExportVerifyModal,
} from "@/features/protocol/components/ExportVerifyModal";
import { OfficialPrintPreview } from "@/features/protocol/components/OfficialPrintPreview";
import { Sheet1Datos } from "@/features/protocol/components/Sheet1Datos";
import { Sheet2Grilla1 } from "@/features/protocol/components/Sheet2Grilla1";
import { Sheet3Grilla2 } from "@/features/protocol/components/Sheet3Grilla2";
import { NoiseProtocol } from "@/features/protocol/types";
import { PwaInstallButton } from "@/features/pwa/components/PwaManager";
import { useSubscription } from "@/features/subscription/SubscriptionContext";
import { exportProtocolToExcel } from "@/services/excelExport";
import {
  createEmptyProtocol,
  createGuideExampleProtocol,
  evaluateMeasurementPoint,
} from "@/services/noiseCalculations";
import { formatDateAr } from "@/utils/formatters";
import {
  BookOpen,
  Bot,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Cloud,
  Crown,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  HelpCircle,
  Lock,
  Menu,
  Printer,
  Save,
  Sparkles,
  Trash2,
  UserCircle2,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";

type ActiveTab =
  | "hoja1"
  | "hoja2"
  | "hoja3"
  | "preview"
  | "herramientas"
  | "agente";

const LOCAL_STORAGE_KEY = "app-ruido-current-protocol-v1";

export default function HomePage() {
  const { user, accessToken, supabaseEnabled, openAuthModal, getAuthHeaders } = useAuth();
  const {
    planTier,
    isPro,
    entitlements,
    openPricingModal,
    refreshSubscription,
    syncPreapproval,
  } = useSubscription();

  const [activeTab, setActiveTab] = useState<ActiveTab>("hoja2");
  const [protocol, setProtocol] = useState<NoiseProtocol>(() =>
    createGuideExampleProtocol()
  );
  const [savedProtocols, setSavedProtocols] = useState<NoiseProtocol[]>([]);
  const [storageMode, setStorageMode] = useState<"supabase_cloud" | "local_device">("local_device");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pendingExportFormat, setPendingExportFormat] = useState<ExportFormat | null>(null);
  const [agentDrawerOpen, setAgentDrawerOpen] = useState(false);
  const [pendingAgentPrompt, setPendingAgentPrompt] = useState<{
    question: string;
    fieldNumber?: number;
    nonce: number;
  } | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Leer shortcut ?tab=... de la PWA y último borrador en localStorage
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get("tab") as ActiveTab | null;
    if (
      tabParam &&
      ["hoja1", "hoja2", "hoja3", "preview", "herramientas", "agente"].includes(tabParam)
    ) {
      setActiveTab(tabParam);
    }

    const subParam = params.get("subscription");
    const preapprovalIdParam = params.get("preapproval_id");
    if (subParam === "preapproval_return") {
      if (preapprovalIdParam) {
        if (accessToken) {
          setSaveFeedback("Confirmando tu suscripción mensual automática con Mercado Pago...");
          void syncPreapproval(preapprovalIdParam).then((res) => {
            if (res.activated) {
              setSaveFeedback("¡Suscripción mensual activa! Ya tenés acceso completo al Plan Pro y al Agente IA.");
            } else {
              setSaveFeedback("Recibimos tu autorización. En instantes se activará tu suscripción mensual.");
            }
            setTimeout(() => setSaveFeedback(null), 6000);
          });
          params.delete("subscription");
          params.delete("preapproval_id");
          const cleanUrl = window.location.pathname + (params.toString() ? `?${params.toString()}` : "");
          window.history.replaceState({}, "", cleanUrl);
        } else if (!supabaseEnabled) {
          params.delete("subscription");
          params.delete("preapproval_id");
          window.history.replaceState({}, "", window.location.pathname);
        }
      } else {
        setSaveFeedback("Verificando el estado de tu suscripción mensual en Mercado Pago...");
        void refreshSubscription();
        params.delete("subscription");
        const cleanUrl = window.location.pathname + (params.toString() ? `?${params.toString()}` : "");
        window.history.replaceState({}, "", cleanUrl);
        setTimeout(() => setSaveFeedback(null), 6000);
      }
    } else if (subParam === "success") {
      setSaveFeedback("¡Pago aprobado! Verificando tu suscripción Pro...");
      void refreshSubscription();
      params.delete("subscription");
      const cleanUrl = window.location.pathname + (params.toString() ? `?${params.toString()}` : "");
      window.history.replaceState({}, "", cleanUrl);
      setTimeout(() => setSaveFeedback(null), 5000);
    } else if (subParam === "pending") {
      setSaveFeedback("Tu pago está pendiente de acreditación en Mercado Pago.");
      params.delete("subscription");
      window.history.replaceState({}, "", window.location.pathname);
      setTimeout(() => setSaveFeedback(null), 5000);
    } else if (subParam === "failure") {
      setSaveFeedback("El pago fue cancelado o rechazado. Podés intentar nuevamente.");
      params.delete("subscription");
      window.history.replaceState({}, "", window.location.pathname);
      setTimeout(() => setSaveFeedback(null), 5000);
    }

    try {
      const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached) as NoiseProtocol;
        if (parsed && parsed.id && parsed.establishment) {
          setProtocol(parsed);
        }
      }
    } catch {
      // Ignorar si no hay caché válida
    }
    void refreshSavedProtocols();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  // Auto-respaldo local del borrador actual (funciona offline en planta)
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(protocol));
    } catch {
      // Ignorar cuota localStorage si hay adjuntos pesados
    }
  }, [protocol]);

  const refreshSavedProtocols = async () => {
    try {
      const res = await fetch("/api/protocols", {
        cache: "no-store",
        headers: {
          ...getAuthHeaders(),
        },
      });
      if (res.ok) {
        const data = (await res.json()) as {
          protocols?: NoiseProtocol[];
          storageMode?: "supabase_cloud" | "local_device";
        };
        if (Array.isArray(data.protocols)) {
          setSavedProtocols(data.protocols);
        }
        if (data.storageMode) {
          setStorageMode(data.storageMode);
        }
      }
    } catch {
      // Silencioso en modo offline
    }
  };

  const handleSaveProtocol = async () => {
    setMobileMenuOpen(false);
    try {
      const res = await fetch("/api/protocols", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...getAuthHeaders(),
        },
        body: JSON.stringify({ protocol }),
      });
      const data = (await res.json()) as {
        protocol?: NoiseProtocol;
        storageMode?: "supabase_cloud" | "local_device";
        error?: string;
        requiresUpgrade?: boolean;
      };
      if (res.status === 403 && data.requiresUpgrade) {
        openPricingModal(data.error);
        return;
      }
      if (res.ok && data.protocol) {
        setProtocol(data.protocol);
        await refreshSavedProtocols();
        setSaveFeedback(
          data.storageMode === "supabase_cloud"
            ? "Guardado en tu nube Supabase"
            : "Protocolo guardado en dispositivo"
        );
        setTimeout(() => setSaveFeedback(null), 3000);
      } else {
        setSaveFeedback(data.error || "No se pudo guardar el protocolo");
        setTimeout(() => setSaveFeedback(null), 3000);
      }
    } catch {
      setSaveFeedback("Guardado localmente en dispositivo (modo offline)");
      setTimeout(() => setSaveFeedback(null), 3000);
    }
  };

  const handleExcelExport = () => {
    setMobileMenuOpen(false);
    setPendingExportFormat("excel");
  };

  const handleDeleteSaved = async (id: string) => {
    try {
      await fetch(`/api/protocols?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: {
          ...getAuthHeaders(),
        },
      });
      await refreshSavedProtocols();
    } catch {
      // Silencioso
    }
  };

  const handleAskAgent = (question: string, fieldNumber?: number) => {
    if (!isPro) {
      openPricingModal(
        "El Agente de IA Normativo Estricto (solo basado en los 4 documentos SRT) es exclusivo para suscriptores del Plan Pro."
      );
      return;
    }
    if (activeTab !== "agente") {
      setAgentDrawerOpen(true);
    }
    setPendingAgentPrompt({
      question,
      fieldNumber,
      nonce: Date.now(),
    });
  };

  const nonCompliantCount = protocol.measurements.filter(
    (m) => evaluateMeasurementPoint(m, protocol.criterion).complies === "NO"
  ).length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* ===================================================================
          HEADER ADAPTATIVO (Desktop + Tablet + Mobile)
         =================================================================== */}
      <header className="no-print sticky top-0 z-30 border-b border-slate-800 bg-slate-950 text-white shadow-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 sm:px-4 py-2.5 sm:py-3">
          {/* Identidad de marca */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-600 text-white shadow-inner">
              <Volume2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h1 className="truncate text-sm sm:text-base font-bold tracking-tight">
                  App Ruido Laboral
                </h1>
                <span className="hidden sm:inline-block rounded-md bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300 border border-cyan-500/30">
                  Res. S.R.T. N° 85/12
                </span>
              </div>
              <p className="truncate text-[11px] sm:text-xs text-slate-400">
                {protocol.establishment.razonSocial || "Sin Razón Social"} ·{" "}
                {protocol.measurements.length} pto(s) ·{" "}
                {nonCompliantCount > 0 ? (
                  <span className="text-red-400 font-semibold">
                    {nonCompliantCount} no cumple(n)
                  </span>
                ) : (
                  <span className="text-emerald-400 font-semibold">Conforme</span>
                )}
              </p>
            </div>
          </div>

          {/* Acciones Desktop & Tablet */}
          <div className="hidden lg:flex items-center gap-2">
            <PwaInstallButton />

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              title="Ver Guía Rápida / Cómo funciona el sistema"
            >
              <HelpCircle className="h-3.5 w-3.5 text-cyan-400" />
              Cómo funciona
            </button>

            {supabaseEnabled && (
              <button
                type="button"
                onClick={openAuthModal}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  user
                    ? "border-emerald-500/40 bg-emerald-950/50 text-emerald-200 hover:bg-emerald-900/60"
                    : "border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800"
                }`}
                title={user ? `Conectado como ${user.email}` : "Ingresar para sincronizar en la nube"}
              >
                {user ? (
                  <>
                    <Cloud className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="max-w-[110px] truncate">{user.email}</span>
                  </>
                ) : (
                  <>
                    <UserCircle2 className="h-3.5 w-3.5 text-cyan-400" />
                    Ingresar
                  </>
                )}
              </button>
            )}

            {/* Pill de Suscripción Gratis / Pro */}
            <button
              type="button"
              onClick={() => openPricingModal()}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors border ${
                isPro
                  ? "border-amber-400/40 bg-amber-500/15 text-amber-300 hover:bg-amber-500/25"
                  : "border-amber-400 bg-amber-400 text-slate-950 hover:bg-amber-300"
              }`}
            >
              <Crown className="h-3.5 w-3.5" />
              {isPro
                ? "Plan Pro Activo"
                : planTier === "single_report"
                ? "Plan 1 Informe Activo"
                : "Gratis · Ver Planes"}
            </button>

            <button
              type="button"
              onClick={() => {
                setProtocol(createGuideExampleProtocol());
                setActiveTab("hoja2");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              title="Cargar ejemplos prácticos de la Guía Práctica N° 2 SRT"
            >
              <BookOpen className="h-3.5 w-3.5 text-cyan-400" />
              Ejemplo SRT
            </button>

            <button
              type="button"
              onClick={() => {
                setProtocol(createEmptyProtocol());
                setActiveTab("hoja1");
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
              Nuevo
            </button>

            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              ({savedProtocols.length})
            </button>

            <button
              type="button"
              onClick={() => void handleSaveProtocol()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Save className="h-3.5 w-3.5" />
              Guardar
            </button>

            <button
              type="button"
              onClick={handleExcelExport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-slate-700"
            >
              {entitlements.excelExport ? (
                <FileSpreadsheet className="h-3.5 w-3.5" />
              ) : (
                <Lock className="h-3 w-3 text-amber-400" />
              )}
              Excel
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isPro) {
                  openPricingModal(
                    "El Agente de IA Normativo está bloqueado. Suscribite al Plan Pro para habilitarlo."
                  );
                  return;
                }
                setAgentDrawerOpen((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors shadow-sm ${
                isPro
                  ? "bg-cyan-600 text-white hover:bg-cyan-500"
                  : "bg-slate-800/80 text-slate-300 border border-slate-700 hover:border-amber-400/60 hover:text-amber-300"
              }`}
              title={
                isPro
                  ? "Abrir Agente IA Normativo"
                  : "Bloqueado · Exclusivo para suscriptores del Plan Pro"
              }
            >
              {isPro ? <Bot className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5 text-amber-400" />}
              <span>{isPro ? "Agente IA" : "Agente IA · Bloqueado (PRO)"}</span>
            </button>
          </div>

          {/* Acciones compactas Mobile & Tablet (< lg) */}
          <div className="flex lg:hidden items-center gap-1.5 shrink-0">
            <PwaInstallButton compact />

            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-cyan-300"
              aria-label="Cómo funciona"
              title="Guía Rápida / Cómo funciona"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => openPricingModal()}
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold border ${
                isPro
                  ? "border-amber-400/40 bg-amber-500/15 text-amber-300"
                  : "border-amber-400 bg-amber-400 text-slate-950"
              }`}
            >
              <Crown className="h-3 w-3" />
              {isPro ? "PRO" : planTier === "single_report" ? "1 Inf." : "Gratis"}
            </button>

            <button
              type="button"
              onClick={() => void handleSaveProtocol()}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white"
              aria-label="Guardar protocolo"
            >
              <Save className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200"
              aria-label="Abrir menú de acciones"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Menú desplegable Mobile/Tablet */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-800 bg-slate-900 px-3 py-3 grid grid-cols-2 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTab("preview");
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl bg-slate-800 px-3 py-2.5 text-xs font-semibold text-white"
            >
              <Printer className="h-4 w-4 text-cyan-400" />
              Vista PDF Oficial
            </button>
            <button
              type="button"
              onClick={handleExcelExport}
              className="flex items-center gap-2 rounded-xl bg-slate-800 px-3 py-2.5 text-xs font-semibold text-emerald-300"
            >
              {entitlements.excelExport ? (
                <FileSpreadsheet className="h-4 w-4" />
              ) : (
                <Lock className="h-4 w-4 text-amber-400" />
              )}
              Excel {!entitlements.excelExport && "(Pro)"}
            </button>
            <button
              type="button"
              onClick={() => {
                setHistoryOpen(true);
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl bg-slate-800 px-3 py-2.5 text-xs font-semibold text-slate-200"
            >
              <FolderOpen className="h-4 w-4 text-cyan-400" />
              Historial ({savedProtocols.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setProtocol(createGuideExampleProtocol());
                setActiveTab("hoja2");
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl bg-slate-800 px-3 py-2.5 text-xs font-semibold text-slate-200"
            >
              <BookOpen className="h-4 w-4 text-cyan-400" />
              Ejemplo Guía SRT
            </button>
            <button
              type="button"
              onClick={() => {
                setProtocol(createEmptyProtocol());
                setActiveTab("hoja1");
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl bg-slate-800 px-3 py-2.5 text-xs font-semibold text-slate-200"
            >
              <FilePlus2 className="h-4 w-4" />
              Nuevo Protocolo
            </button>
            {supabaseEnabled && (
              <button
                type="button"
                onClick={() => {
                  openAuthModal();
                  setMobileMenuOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl bg-slate-800 px-3 py-2.5 text-xs font-semibold text-emerald-300"
              >
                {user ? <Cloud className="h-4 w-4" /> : <UserCircle2 className="h-4 w-4" />}
                <span className="truncate">{user ? user.email : "Ingresar / Nube"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setGuideOpen(true);
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl bg-slate-800 px-3 py-2.5 text-xs font-semibold text-cyan-300"
            >
              <HelpCircle className="h-4 w-4" />
              Cómo funciona
            </button>
            <button
              type="button"
              onClick={() => {
                openPricingModal();
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-2 rounded-xl bg-amber-400 px-3 py-2.5 text-xs font-bold text-slate-950"
            >
              <Crown className="h-4 w-4" />
              {isPro ? "Gestionar Plan Pro" : "Ver Plan Pro"}
            </button>
          </div>
        )}

        {/* Pestañas superiores en Tablet y Desktop (md+) */}
        <div className="hidden md:block border-t border-slate-800 bg-slate-900/95">
          <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-1.5 no-scrollbar">
            {(
              [
                { id: "hoja1", label: "Hoja 1/3 · Datos (1–16)", icon: FileText },
                { id: "hoja2", label: "Hoja 2/3 · Grilla 1 y Cálculos (17–34)", icon: ClipboardCheck },
                { id: "hoja3", label: "Hoja 3/3 · Conclusiones y Mejoras (35–42)", icon: Sparkles },
                { id: "preview", label: "Vista Oficial / PDF", icon: Printer },
                { id: "herramientas", label: "Tabla y Herramientas", icon: Calculator },
                {
                  id: "agente",
                  label: isPro ? "Agente IA Normativo" : "Agente IA (Solo Suscriptores)",
                  icon: isPro ? Bot : Lock,
                },
              ] as Array<{ id: ActiveTab; label: string; icon: typeof FileText }>
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    isActive
                      ? "bg-white text-slate-950 shadow-sm"
                      : tab.id === "agente" && !isPro
                      ? "text-amber-300 hover:bg-slate-800"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Banner discreto Plan Gratuito (recordatorio de valor IA Pro) */}
      {!isPro && (
        <div className="no-print border-b border-amber-200 bg-amber-50/90 px-3 py-2">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>
                Estás usando el <strong>Plan Gratuito</strong> (cálculo completo hasta 5 puntos).
                El <strong>Agente de IA Normativo</strong> y la exportación a Excel son exclusivos
                de <strong>Suscriptores Pro</strong>.
              </span>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-950 hover:bg-amber-100"
              >
                Cómo funciona
              </button>
              <button
                type="button"
                onClick={() => openPricingModal()}
                className="rounded-lg bg-slate-950 px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:bg-slate-800"
              >
                Ver Plan Pro
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast de guardado */}
      {saveFeedback && (
        <div className="no-print fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xl border border-slate-700">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {saveFeedback}
        </div>
      )}

      {/* Contenido Principal (con padding inferior seguro para la barra móvil) */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-3 sm:px-4 py-4 sm:py-6 pb-24 md:pb-8">
        {activeTab === "hoja1" && (
          <Sheet1Datos
            protocol={protocol}
            onChange={setProtocol}
            onAskAgent={handleAskAgent}
          />
        )}
        {activeTab === "hoja2" && (
          <Sheet2Grilla1
            protocol={protocol}
            onChange={setProtocol}
            onAskAgent={handleAskAgent}
          />
        )}
        {activeTab === "hoja3" && (
          <Sheet3Grilla2
            protocol={protocol}
            onChange={setProtocol}
            onAskAgent={handleAskAgent}
          />
        )}
        {activeTab === "preview" && <OfficialPrintPreview protocol={protocol} />}
        {activeTab === "herramientas" && <QuickToolsPanel />}
        {activeTab === "agente" && (
          <NormativeAgentDrawer
            mode="panel"
            pendingPrompt={pendingAgentPrompt}
          />
        )}
      </main>

      <AppFooter />

      {/* ===================================================================
          BARRA DE NAVEGACIÓN INFERIOR NATIVA PWA (solo Mobile < md)
         =================================================================== */}
      <nav className="no-print md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe shadow-[0_-4px_16px_rgba(15,23,42,0.08)]">
        <div className="grid grid-cols-5">
          {(
            [
              { id: "hoja1", label: "Datos", icon: FileText },
              { id: "hoja2", label: "Grilla", icon: ClipboardCheck },
              { id: "hoja3", label: "Mejoras", icon: Sparkles },
              { id: "herramientas", label: "Tabla", icon: Calculator },
              { id: "agente", label: isPro ? "IA" : "IA Pro", icon: isPro ? Bot : Lock },
            ] as Array<{ id: ActiveTab; label: string; icon: typeof FileText }>
          ).map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const isProLocked = item.id === "agente" && !isPro;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold transition-colors ${
                  isActive
                    ? "text-cyan-700"
                    : isProLocked
                    ? "text-amber-700"
                    : "text-slate-500"
                }`}
              >
                {isActive && (
                  <span className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-cyan-600" />
                )}
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modal de Verificación / Vista Previa antes de descargar (todos los planes) */}
      <ExportVerifyModal
        open={pendingExportFormat !== null}
        format={pendingExportFormat ?? "excel"}
        protocol={protocol}
        onClose={() => setPendingExportFormat(null)}
        onConfirmedExport={(fmt) => {
          if (fmt === "excel") {
            exportProtocolToExcel(protocol);
          } else {
            setActiveTab("preview");
            setTimeout(() => window.print(), 250);
          }
        }}
      />

      {/* Modal Guía Rápida / Cómo funciona */}
      <HowItWorksModal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        onLoadExample={() => {
          setProtocol(createGuideExampleProtocol());
          setActiveTab("hoja2");
        }}
        onOpenAgent={() => setActiveTab("agente")}
      />

      {/* Drawer lateral del Agente IA (solo se monta cuando el usuario es suscriptor Pro) */}
      {isPro && (
        <div className="no-print">
          <NormativeAgentDrawer
            mode="drawer"
            open={agentDrawerOpen && activeTab !== "agente"}
            onClose={() => setAgentDrawerOpen(false)}
            pendingPrompt={pendingAgentPrompt}
          />
        </div>
      )}

      {/* Modal de Historial de Protocolos Guardados */}
      {historyOpen && (
        <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4">
          <div className="w-full max-w-2xl rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Historial de Protocolos Guardados
                </h2>
                <p className="text-xs text-slate-500">
                  {storageMode === "supabase_cloud"
                    ? "Sincronizado en la nube (Supabase RLS)."
                    : "Guardado local en este equipo (ingresá con tu cuenta para sincronizar en Supabase)."}{" "}
                  {entitlements.maxSavedProtocols !== null
                    ? `Plan Gratuito: hasta ${entitlements.maxSavedProtocols} expediente.`
                    : "Plan Pro: ilimitados."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[70vh] overflow-y-auto p-4 space-y-2.5">
              {savedProtocols.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  Todavía no guardaste ningún protocolo. Tocá <strong>Guardar</strong> para
                  almacenarlo en tu historial.
                </p>
              ) : (
                savedProtocols.map((item) => {
                  const nonComp = item.measurements.filter(
                    (m) => evaluateMeasurementPoint(m, item.criterion).complies === "NO"
                  ).length;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 hover:border-cyan-400 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setProtocol(item);
                          setHistoryOpen(false);
                        }}
                        className="flex-1 text-left min-w-0"
                      >
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {item.establishment.razonSocial || "Sin Razón Social"}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          C.U.I.T.: {item.establishment.cuit || "—"} · Fecha:{" "}
                          {formatDateAr(item.context.measurementDate)} ·{" "}
                          {item.measurements.length} punto(s)
                        </p>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            nonComp === 0
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {nonComp === 0 ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <XCircle className="h-3 w-3" />
                          )}
                          {nonComp === 0 ? "Conforme" : `${nonComp} NO`}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleDeleteSaved(item.id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          title="Eliminar"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
