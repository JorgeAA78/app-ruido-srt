"use client";

import { FileText, ShieldCheck, X } from "lucide-react";

export type LegalDocType = "terms" | "privacy" | null;

interface LegalModalProps {
  doc: LegalDocType;
  onClose: () => void;
}

export function LegalModal({ doc, onClose }: LegalModalProps) {
  if (!doc) return null;

  const isTerms = doc === "terms";

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 p-0 sm:p-4 backdrop-blur-xs">
      <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-950 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            {isTerms ? (
              <FileText className="h-5 w-5 text-cyan-400" />
            ) : (
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
            )}
            <h2 className="text-sm sm:text-base font-bold">
              {isTerms ? "Términos y Condiciones de Uso" : "Política de Privacidad"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Cerrar documento legal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs sm:text-sm leading-relaxed text-slate-700">
          {isTerms ? (
            <>
              <p>
                El uso de <strong>App Ruido Laboral (Res. S.R.T. N° 85/12)</strong> implica la
                aceptación plena de los presentes Términos y Condiciones.
              </p>
              <div>
                <h3 className="font-bold text-slate-900">1. Alcance de la herramienta</h3>
                <p className="mt-1">
                  La plataforma es una herramienta técnica de asistencia para el cálculo de
                  exposición al ruido laboral y confección del protocolo basado en la Resolución
                  S.R.T. N° 85/12, Anexo V de la Res. MTEySS 295/03 y Guía Práctica N° 2 de la
                  S.R.T. La verificación en campo, calibración instrumental y validación final bajo
                  firma corresponden exclusivamente al Profesional interviniente habilitado.
                </p>
              </div>
              <div>
                <h3 className="font-bold text-slate-900">2. Plan Gratuito y Plan Pro</h3>
                <p className="mt-1">
                  La versión gratuita ofrece acceso permanente a las funciones básicas con límites
                  operativos (hasta 5 puntos por protocolo, 1 expediente guardado y PDF con marca de
                  agua <em>precisohys</em>). El Plan Pro desbloquea funciones avanzadas, exportación
                  sin marca de agua, Excel oficial y acceso exclusivo al Agente de IA Normativo.
                </p>
              </div>
              <div>
                <h3 className="font-bold text-slate-900">3. Suscripciones y Pagos</h3>
                <p className="mt-1">
                  Los pagos de suscripciones se procesan de forma segura a través de{" "}
                  <strong>Mercado Pago</strong>. La plataforma no almacena datos de tarjetas ni
                  credenciales bancarias.
                </p>
              </div>
              <div>
                <h3 className="font-bold text-slate-900">4. Uso aceptable del Agente de IA</h3>
                <p className="mt-1">
                  El Agente de IA está limitado estrictamente a la documentación normativa cargada.
                  Queda prohibido el uso automatizado masivo, scraping o intentos de alteración de
                  sus restricciones de seguridad.
                </p>
              </div>
            </>
          ) : (
            <>
              <p>
                En <strong>App Ruido Laboral</strong> protegemos la confidencialidad de tus datos
                personales y de los relevamientos técnicos cargados en la plataforma.
              </p>
              <div>
                <h3 className="font-bold text-slate-900">1. Datos recopilados</h3>
                <p className="mt-1">
                  Solo almacenamos tu correo electrónico de acceso y los protocolos de medición que
                  decidas guardar en tu cuenta. Si usás la app sin iniciar sesión, los datos se
                  mantienen localmente en tu dispositivo.
                </p>
              </div>
              <div>
                <h3 className="font-bold text-slate-900">2. Aislamiento y seguridad (RLS)</h3>
                <p className="mt-1">
                  Los datos sincronizados en la nube se resguardan en base de datos cifrada bajo
                  políticas estrictas de <strong>Row Level Security (RLS)</strong>: únicamente tu
                  cuenta autenticada puede leer, modificar o eliminar tus propios protocolos.
                </p>
              </div>
              <div>
                <h3 className="font-bold text-slate-900">3. Procesamiento de pagos y correos</h3>
                <p className="mt-1">
                  Los pagos son procesados íntegramente por <strong>Mercado Pago</strong> bajo sus
                  estándares de seguridad PCI-DSS. Los correos transaccionales de confirmación de
                  cuenta se envían únicamente para autenticar tu acceso.
                </p>
              </div>
              <div>
                <h3 className="font-bold text-slate-900">4. Derechos del usuario</h3>
                <p className="mt-1">
                  Podés eliminar tus protocolos guardados en cualquier momento desde el historial o
                  solicitar la baja de tu cuenta escribiendo a nuestro canal de soporte.
                </p>
              </div>
            </>
          )}

          <div className="border-t border-slate-100 pt-3 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
