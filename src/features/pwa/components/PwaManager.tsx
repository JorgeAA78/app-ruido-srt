"use client";

import { Download, Share, Smartphone, WifiOff, X } from "lucide-react";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface PwaContextValue {
  canInstall: boolean;
  isStandalone: boolean;
  isIos: boolean;
  isOffline: boolean;
  triggerInstall: () => Promise<void>;
  showIosHelp: boolean;
  setShowIosHelp: (open: boolean) => void;
}

const PwaContext = createContext<PwaContextValue | null>(null);

export function PwaProvider({ children }: { children: ReactNode }) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [showIosHelp, setShowIosHelp] = useState(false);

  useEffect(() => {
    // En desarrollo desregistramos el SW y limpiamos cachés viejas para que Fast Refresh muestre siempre los cambios al instante.
    // En producción registramos /sw.js para soporte PWA offline completo.
    if ("serviceWorker" in navigator) {
      if (process.env.NODE_ENV === "production") {
        navigator.serviceWorker.register("/sw.js").catch(() => {
          // Silencioso en entornos sin soporte SW
        });
      } else {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((r) => r.unregister())))
          .catch(() => {});
        if ("caches" in window) {
          caches
            .keys()
            .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
            .catch(() => {});
        }
      }
    }

    const standaloneCheck =
      window.matchMedia("(display-mode: standalone)").matches ||
      // @ts-expect-error Safari iOS standalone flag
      Boolean(window.navigator.standalone);
    setIsStandalone(standaloneCheck);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIos(/iphone|ipad|ipod/.test(ua) && !standaloneCheck);

    setIsOffline(!navigator.onLine);

    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const handleInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const triggerInstall = useCallback(async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === "accepted") {
        setDeferredPrompt(null);
      }
      return;
    }
    if (isIos) {
      setShowIosHelp(true);
    }
  }, [deferredPrompt, isIos]);

  return (
    <PwaContext.Provider
      value={{
        canInstall: Boolean(deferredPrompt) || isIos,
        isStandalone,
        isIos,
        isOffline,
        triggerInstall,
        showIosHelp,
        setShowIosHelp,
      }}
    >
      {children}

      {/* Aviso discreto cuando el profesional trabaja sin señal en planta */}
      {isOffline && (
        <div className="no-print fixed top-16 left-1/2 z-40 -translate-x-1/2 flex items-center gap-2 rounded-full bg-amber-900 px-3.5 py-1.5 text-[11px] font-semibold text-amber-100 shadow-lg border border-amber-700">
          <WifiOff className="h-3.5 w-3.5" />
          Modo Offline activo · Cálculos y guardado local disponibles
        </div>
      )}

      {/* Modal rápido de instalación para iPhone / iPad (iOS Safari) */}
      {showIosHelp && (
        <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-cyan-700" />
                <h3 className="text-sm font-bold text-slate-900">
                  Instalar App en iPhone / iPad
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIosHelp(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol className="mt-3 space-y-2 text-xs text-slate-600 list-decimal pl-4">
              <li>
                Tocá el botón <strong>Compartir</strong>{" "}
                <Share className="inline h-3.5 w-3.5 text-cyan-700" /> en la barra de Safari.
              </li>
              <li>
                Elegí <strong>&ldquo;Agregar a pantalla de inicio&rdquo;</strong>.
              </li>
              <li>
                Tocá <strong>Agregar</strong> para usarla a pantalla completa y sin conexión.
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIosHelp(false)}
              className="mt-4 w-full rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </PwaContext.Provider>
  );
}

export function usePwa() {
  const ctx = useContext(PwaContext);
  if (!ctx) {
    throw new Error("usePwa debe utilizarse dentro de PwaProvider");
  }
  return ctx;
}

export function PwaInstallButton({ compact = false }: { compact?: boolean }) {
  const { canInstall, isStandalone, triggerInstall } = usePwa();
  if (isStandalone || !canInstall) return null;

  return (
    <button
      type="button"
      onClick={() => void triggerInstall()}
      className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-950/60 px-2.5 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-900 transition-colors"
      title="Instalar como aplicación en este dispositivo"
    >
      <Download className="h-3.5 w-3.5" />
      {!compact && <span>Instalar App</span>}
    </button>
  );
}
