"use client";

import {
  BillingOption,
  MEMBERSHIP_CARDS,
  MEMBERSHIP_LABELS,
  MEMBERSHIP_PRICES_ARS,
} from "@/config/plans";
import { useAuth } from "@/features/auth/AuthContext";
import { useSubscription } from "@/features/subscription/SubscriptionContext";
import { formatDateAr } from "@/utils/formatters";
import {
  Bot,
  Check,
  Crown,
  FileCheck2,
  Lock,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

function formatArs(value: number): string {
  if (value === 0) return "$0";
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(value);
}

export function PricingModal() {
  const { user, profile, supabaseEnabled, openAuthModal } = useAuth();
  const {
    pricingOpen,
    closePricingModal,
    blockedFeatureReason,
    planTier,
    isPro,
    session,
    paymentGatewayConfigured,
    demoUpgradeEnabled,
    startUpgrade,
    cancelAutoRenew,
    downgradeToFree,
  } = useSubscription();

  const [selectedOption, setSelectedOption] = useState<BillingOption>("monthly");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState(session?.subscriberEmail ?? "");
  const [phone, setPhone] = useState("");
  const [dniCuit, setDniCuit] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      if (profile.firstName) setFirstName(profile.firstName);
      if (profile.lastName) setLastName(profile.lastName);
      if (profile.email) setEmail(profile.email);
      if (profile.phone) setPhone(profile.phone);
      if (profile.dniCuit) setDniCuit(profile.dniCuit);
    } else if (user?.email) {
      setEmail(user.email);
    }
  }, [profile, user?.email]);

  if (!pricingOpen) return null;

  const selectedPrice = MEMBERSHIP_PRICES_ARS[selectedOption];
  const selectedLabel = MEMBERSHIP_LABELS[selectedOption];

  const handleSubscribe = async () => {
    if (paymentGatewayConfigured && supabaseEnabled && !user) {
      closePricingModal();
      openAuthModal();
      return;
    }
    if (!firstName.trim() || !lastName.trim() || !(email.trim() || user?.email)) {
      setError("Completá Nombre, Apellido y Email para registrar tu membresía.");
      return;
    }
    setSubmitting(true);
    setError(null);
    const res = await startUpgrade(selectedOption, {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: (email.trim() || user?.email || "").toLowerCase(),
      phone: phone.trim(),
      dniCuit: dniCuit.trim(),
    });
    setSubmitting(false);
    if (!res.ok && res.error) {
      setError(res.error);
    }
  };

  const handleCancelAutoRenew = async () => {
    setCancelling(true);
    setError(null);
    setStatusMessage(null);
    const res = await cancelAutoRenew();
    setCancelling(false);
    setConfirmingCancel(false);
    if (!res.ok) {
      setError(res.error || "No se pudo cancelar el débito automático.");
    } else {
      const untilLabel = res.expiresAt
        ? formatDateAr(res.expiresAt.slice(0, 10))
        : "el cierre del período actual";
      setStatusMessage(
        `Renovación automática cancelada en Mercado Pago. Seguís teniendo acceso Pro hasta el ${untilLabel}.`
      );
    }
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 p-0 sm:p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200">
        {/* Cabecera */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-950 px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300 border border-amber-400/30">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">
                Membresías App Ruido Laboral · Res. S.R.T. N° 85/12
              </h2>
              <p className="text-xs text-slate-300">
                Elegí entre Plan Gratuito, pago único Por 1 Informe ($10.000), Abono Mensual automático ($20.000/mes) o Abono Anual ($200.000).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closePricingModal}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Cerrar planes"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Motivo por el que se abrió el modal */}
          {blockedFeatureReason && !isPro && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
              <Lock className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <p className="font-bold">Función disponible en membresías pagas</p>
                <p className="mt-0.5">{blockedFeatureReason}</p>
              </div>
            </div>
          )}

          {/* Estado actual si ya tiene membresía paga */}
          {planTier !== "free" && session && (
            <div className="space-y-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-950">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold">
                        Membresía Activa:{" "}
                        {session.billingCycle ? MEMBERSHIP_LABELS[session.billingCycle] : "Plan Pro"}
                      </p>
                      {session.autoRenew && (
                        <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          Débito automático activo
                        </span>
                      )}
                    </div>
                    <p className="text-emerald-800">
                      {session.subscriberEmail} · Vigente hasta{" "}
                      {session.expiresAt ? formatDateAr(session.expiresAt.slice(0, 10)) : "—"}
                      {isPro
                        ? " · Agente IA y todas las funciones Pro habilitadas."
                        : " · PDF sin marca de agua y Excel habilitados (Agente IA exclusivo Abono Mensual/Anual)."}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {session.autoRenew && !confirmingCancel && (
                    <button
                      type="button"
                      onClick={() => setConfirmingCancel(true)}
                      className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      Cancelar débito automático
                    </button>
                  )}
                  {demoUpgradeEnabled && (
                    <button
                      type="button"
                      onClick={() => void downgradeToFree()}
                      className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 font-semibold text-emerald-900 hover:bg-emerald-100"
                    >
                      Cambiar a vista Gratis (probar bloqueo)
                    </button>
                  )}
                </div>
              </div>

              {confirmingCancel && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-white px-3 py-2 text-[11px] text-slate-700">
                  <span>
                    ¿Confirmás cancelar la renovación automática mensual en Mercado Pago? No se
                    volverá a cobrar y conservás tu Plan Pro hasta el{" "}
                    <strong>
                      {session.expiresAt ? formatDateAr(session.expiresAt.slice(0, 10)) : "vencimiento"}
                    </strong>
                    .
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={cancelling}
                      onClick={() => void handleCancelAutoRenew()}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      {cancelling ? "Cancelando..." : "Sí, cancelar renovación"}
                    </button>
                    <button
                      type="button"
                      disabled={cancelling}
                      onClick={() => setConfirmingCancel(false)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Mantener activa
                    </button>
                  </div>
                </div>
              )}

              {statusMessage && (
                <p className="rounded-lg border border-emerald-300 bg-white px-3 py-2 font-medium text-emerald-900">
                  {statusMessage}
                </p>
              )}
            </div>
          )}

          {/* 4 Tarjetas de Membresías */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {MEMBERSHIP_CARDS.map((card) => {
              const isPaidOption = card.billingOption !== null;
              const isSelected = isPaidOption && selectedOption === card.billingOption;
              const isDarkCard = card.featured || isSelected;
              const isCurrent =
                (card.id === "free" && planTier === "free") ||
                (card.billingOption !== null &&
                  planTier !== "free" &&
                  session?.billingCycle === card.billingOption);

              return (
                <div
                  key={card.id}
                  onClick={() => {
                    if (card.billingOption) {
                      setSelectedOption(card.billingOption);
                    }
                  }}
                  className={`flex flex-col rounded-2xl border p-4 transition-all ${
                    isPaidOption ? "cursor-pointer" : ""
                  } ${
                    isSelected
                      ? "border-cyan-500 bg-gradient-to-b from-slate-950 to-slate-900 text-white shadow-lg ring-2 ring-cyan-400/50"
                      : isDarkCard
                      ? "border-slate-700 bg-slate-900 text-white"
                      : "border-slate-200 bg-slate-50/80 text-slate-900 hover:border-cyan-300"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                        isDarkCard
                          ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/30"
                          : card.id === "single_report"
                          ? "bg-sky-100 text-sky-900"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {card.tier === "pro" && <Sparkles className="h-2.5 w-2.5" />}
                      {card.id === "single_report" && <FileCheck2 className="h-2.5 w-2.5" />}
                      {card.badge}
                    </span>
                    {isCurrent && (
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                        Actual
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2.5 text-base font-bold">{card.name}</h3>
                  <p
                    className={`mt-1 text-[11px] leading-snug ${
                      isDarkCard ? "text-slate-300" : "text-slate-600"
                    }`}
                  >
                    {card.tagline}
                  </p>

                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-2xl font-extrabold">{formatArs(card.priceArs)}</span>
                    {card.periodLabel && (
                      <span
                        className={`text-[11px] ${
                          isDarkCard ? "text-slate-400" : "text-slate-500"
                        }`}
                      >
                        {card.periodLabel}
                      </span>
                    )}
                  </div>

                  <ul className="mt-3.5 flex-1 space-y-1.5 text-[11px]">
                    {card.features.map((feat, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        {feat.included ? (
                          <Check
                            className={`h-3.5 w-3.5 shrink-0 mt-0.5 ${
                              feat.highlight
                                ? isDarkCard
                                  ? "text-amber-400"
                                  : "text-cyan-700"
                                : isDarkCard
                                ? "text-cyan-400"
                                : "text-emerald-600"
                            }`}
                          />
                        ) : (
                          <Lock className="h-3 w-3 shrink-0 mt-0.5 text-slate-400" />
                        )}
                        <span
                          className={
                            feat.included
                              ? feat.highlight
                                ? isDarkCard
                                  ? "font-semibold text-amber-100"
                                  : "font-semibold text-slate-900"
                                : ""
                              : "text-slate-400 line-through"
                          }
                        >
                          {feat.text}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4">
                    {isPaidOption ? (
                      <button
                        type="button"
                        onClick={() => setSelectedOption(card.billingOption!)}
                        className={`w-full rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                          isSelected
                            ? "bg-cyan-500 text-slate-950"
                            : isDarkCard
                            ? "bg-slate-800 text-white hover:bg-slate-700"
                            : "bg-slate-900 text-white hover:bg-cyan-700"
                        }`}
                      >
                        {isSelected ? "✓ Seleccionado" : `Elegir ${card.name}`}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={closePricingModal}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Seguir Gratis
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Panel de datos del suscriptor + Botón de pago único para la opción elegida */}
          {!isPro && (
            <div className="rounded-2xl border border-slate-200 bg-slate-950 p-4 sm:p-5 text-white">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
                    Paso final · Datos del titular de la membresía
                  </p>
                  <h3 className="text-sm font-bold">
                    {selectedLabel} — <span className="text-amber-300">{formatArs(selectedPrice)}</span>
                  </h3>
                </div>
                <span className="text-[11px] text-slate-400">
                  Te enviaremos confirmación y comprobante a tu email
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Nombre *"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Apellido *"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email *"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Teléfono / WhatsApp"
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={dniCuit}
                  onChange={(e) => setDniCuit(e.target.value)}
                  placeholder="DNI / C.U.I.T."
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="mt-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSubscribe()}
                  className="flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-cyan-500 px-6 py-2.5 text-xs font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50 transition-colors"
                >
                  {selectedOption === "single_report" ? (
                    <FileCheck2 className="h-4 w-4" />
                  ) : (
                    <Bot className="h-4 w-4" />
                  )}
                  {submitting
                    ? "Procesando..."
                    : paymentGatewayConfigured
                    ? supabaseEnabled && !user
                      ? "Ingresá con tu cuenta para pagar con Mercado Pago"
                      : selectedOption === "monthly"
                      ? `Suscribirme ${formatArs(selectedPrice)}/mes con Mercado Pago`
                      : `Pagar ${formatArs(selectedPrice)} con Mercado Pago`
                    : `Activar ${selectedLabel} (Modo Prueba Local)`}
                </button>

                {paymentGatewayConfigured && selectedOption === "monthly" && (
                  <p className="text-[11px] text-slate-300">
                    Débito automático mensual por Mercado Pago (tarjeta o dinero en cuenta). Podés
                    cancelar en 1 clic cuando quieras.
                  </p>
                )}

                {!paymentGatewayConfigured && demoUpgradeEnabled && (
                  <p className="text-[11px] text-slate-400">
                    Entorno en modo prueba local. En producción el cobro se procesa por Mercado Pago.
                  </p>
                )}
              </div>
            </div>
          )}

          {error && (
            <p className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 border border-red-200">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-600">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo-mercadopago.webp"
              alt="Mercado Pago"
              className="h-5 w-5 object-contain"
            />
            <span>
              <strong>Pagos seguros por Mercado Pago</strong> · Tus datos bancarios nunca pasan por
              nuestros servidores.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
