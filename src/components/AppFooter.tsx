"use client";

import { LegalDocType, LegalModal } from "@/components/LegalModal";
import { ExternalLink, ShieldCheck } from "lucide-react";
import { useState } from "react";

export function AppFooter() {
  const [openDoc, setOpenDoc] = useState<LegalDocType>(null);
  const year = new Date().getFullYear();

  return (
    <>
      <footer className="no-print border-t border-slate-200 bg-white text-slate-600 mb-16 md:mb-0">
        <div className="mx-auto max-w-7xl px-4 py-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            {/* Logo Preciso H&S + Enlaces legales y derechos */}
            <div className="flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-precisohys.png"
                alt="Preciso H&S"
                className="h-9 w-auto object-contain shrink-0"
              />
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1 text-xs font-semibold text-slate-700">
                  <button
                    type="button"
                    onClick={() => setOpenDoc("terms")}
                    className="hover:text-cyan-700 hover:underline transition-colors"
                  >
                    Términos y Condiciones
                  </button>
                  <span className="text-slate-300">•</span>
                  <button
                    type="button"
                    onClick={() => setOpenDoc("privacy")}
                    className="hover:text-cyan-700 hover:underline transition-colors"
                  >
                    Privacidad
                  </button>
                  <span className="text-slate-300">•</span>
                  <a
                    href="https://preta-design-studio.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-slate-700 hover:text-cyan-700 hover:underline transition-colors"
                  >
                    Creado por <strong>Preta Design Studio</strong>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <p className="text-[11px] text-slate-500">
                  © {year} App Ruido Laboral · Preciso H&amp;S. Todos los derechos reservados.
                </p>
              </div>
            </div>

            {/* Sello Pagos seguros por Mercado Pago con logo oficial */}
            <div className="flex justify-center md:justify-end">
              <div className="inline-flex items-center gap-2.5 rounded-xl border border-sky-200 bg-sky-50/80 px-3.5 py-2 text-xs font-semibold text-sky-950 shadow-2xs">
                <ShieldCheck className="h-4 w-4 text-sky-600 shrink-0" />
                <span>Pagos seguros por</span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2 py-0.5 border border-sky-200 text-[11px] font-bold text-sky-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/logo-mercadopago.webp"
                    alt="Mercado Pago"
                    className="h-5 w-5 object-contain"
                  />
                  Mercado Pago
                </span>
              </div>
            </div>
          </div>
        </div>
      </footer>

      <LegalModal doc={openDoc} onClose={() => setOpenDoc(null)} />
    </>
  );
}
