"use client";

import { useAuth } from "@/features/auth/AuthContext";
import {
  CheckCircle2,
  Cloud,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  Save,
  UserPlus,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useState } from "react";

export function AuthModal() {
  const {
    authModalOpen,
    passwordRecoveryMode,
    closeAuthModal,
    user,
    profile,
    updateProfile,
    signIn,
    signUp,
    resendConfirmation,
    requestPasswordReset,
    updatePassword,
    signOut,
  } = useAuth();

  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [dniCuit, setDniCuit] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [professionTitle, setProfessionTitle] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [province, setProvince] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [needsEmailConfirm, setNeedsEmailConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setFirstName(profile.firstName || "");
      setLastName(profile.lastName || "");
      setPhone(profile.phone || "");
      setDniCuit(profile.dniCuit || "");
      setRegistrationNumber(profile.registrationNumber || "");
      setProfessionTitle(profile.professionTitle || "");
      setCompanyName(profile.companyName || "");
      setProvince(profile.province || "");
    }
  }, [profile]);

  if (!authModalOpen) return null;

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setNeedsEmailConfirm(false);
    setSubmitting(true);

    if (mode === "forgot") {
      const res = await requestPasswordReset(email);
      if (!res.ok && res.error) {
        setError(res.error);
      } else {
        setInfo(
          res.message ||
            "Si el correo está registrado, te enviamos un enlace en español para restablecer tu contraseña."
        );
      }
    } else if (mode === "login") {
      const res = await signIn(email, password);
      if (!res.ok && res.error) {
        setError(res.error);
        if (res.needsConfirmation) setNeedsEmailConfirm(true);
      }
    } else {
      const res = await signUp({
        email,
        password,
        firstName,
        lastName,
        phone,
        registrationNumber,
      });
      if (!res.ok && res.error) {
        setError(res.error);
      } else if (res.needsConfirmation) {
        setNeedsEmailConfirm(true);
        setInfo(
          "¡Cuenta creada! Te enviamos un correo en español para confirmar tu cuenta y luego iniciar sesión."
        );
      }
    }

    setSubmitting(false);
  };

  const handleUpdatePassword = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (newPassword.length < 6) {
      setError("La nueva contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setSubmitting(true);
    const res = await updatePassword(newPassword);
    setSubmitting(false);
    if (!res.ok && res.error) {
      setError(res.error);
    } else {
      setNewPassword("");
      setConfirmNewPassword("");
      setInfo("¡Contraseña actualizada correctamente! Ya podés usar tu cuenta.");
    }
  };

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);
    const res = await updateProfile({
      firstName,
      lastName,
      phone,
      dniCuit,
      registrationNumber,
      professionTitle,
      companyName,
      province,
    });
    setSubmitting(false);
    if (!res.ok && res.error) {
      setError(res.error);
    } else {
      setInfo("Perfil profesional actualizado correctamente en Supabase.");
    }
  };

  const handleResend = async () => {
    if (!email.trim() || resending) return;
    setResending(true);
    setError(null);
    const res = await resendConfirmation(email);
    if (!res.ok && res.error) {
      setError(res.error);
    } else {
      setInfo("Si el correo está pendiente de confirmación, te reenviamos el enlace en español.");
    }
    setResending(false);
  };

  return (
    <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 p-0 sm:p-4 backdrop-blur-xs">
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200">
        {/* Cabecera */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-3 bg-slate-950 px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
              <Cloud className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold">
                {user ? "Mi Cuenta y Perfil Profesional" : "Cuenta en la Nube (Supabase)"}
              </h2>
              <p className="text-[11px] text-slate-300">
                Tus datos, protocolos y suscripción Pro vinculados a tu usuario.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Cerrar ventana de cuenta"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          {passwordRecoveryMode && user ? (
            <form onSubmit={handleUpdatePassword} className="space-y-3.5">
              <div className="rounded-xl border border-cyan-200 bg-cyan-50 p-3 text-xs text-cyan-950">
                <p className="font-bold">Elegí tu nueva contraseña</p>
                <p className="mt-0.5 text-[11px] text-cyan-900">
                  Cuenta: <span className="font-mono">{user.email}</span>
                </p>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Nueva contraseña *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Confirmar nueva contraseña *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  placeholder="Repetí tu nueva contraseña"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                />
              </div>
              {error && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </p>
              )}
              {info && (
                <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  {info}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-bold text-white hover:bg-cyan-700 disabled:opacity-50"
              >
                <KeyRound className="h-4 w-4" />
                {submitting ? "Guardando..." : "Guardar nueva contraseña"}
              </button>
            </form>
          ) : user ? (
            <form onSubmit={handleProfileSave} className="space-y-3.5">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
                <div className="flex items-center gap-2 font-bold">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Sesión activa: <span className="font-mono">{user.email}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Nombre *
                  </label>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Nombre"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900 focus:border-cyan-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Apellido *
                  </label>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Apellido"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900 focus:border-cyan-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Teléfono / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+54 9 11 ..."
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900 focus:border-cyan-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    DNI / C.U.I.T.
                  </label>
                  <input
                    type="text"
                    value={dniCuit}
                    onChange={(e) => setDniCuit(e.target.value)}
                    placeholder="XX-XXXXXXXX-X"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900 focus:border-cyan-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Matrícula Profesional
                  </label>
                  <input
                    type="text"
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    placeholder="Mat. Prof. N°..."
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900 focus:border-cyan-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Provincia
                  </label>
                  <input
                    type="text"
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    placeholder="Buenos Aires, Córdoba..."
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900 focus:border-cyan-600 focus:outline-none"
                  />
                </div>
                <div className="col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Título / Profesión
                  </label>
                  <input
                    type="text"
                    value={professionTitle}
                    onChange={(e) => setProfessionTitle(e.target.value)}
                    placeholder="Lic. / Téc. / Ing. en Higiene y Seguridad"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900 focus:border-cyan-600 focus:outline-none"
                  />
                </div>
                <div className="col-span-2">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-700">
                    Consultora / Estudio / Empresa
                  </label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Nombre de tu estudio o empresa"
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs text-slate-900 focus:border-cyan-600 focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {error}
                </p>
              )}
              {info && (
                <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  {info}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-bold text-white hover:bg-cyan-700 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {submitting ? "Guardando..." : "Guardar datos de perfil"}
              </button>

              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  closeAuthModal();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                Cerrar sesión
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              {/* Switch Login / Registro */}
              <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 border border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError(null);
                    setInfo(null);
                  }}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                    mode === "login"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setError(null);
                    setInfo(null);
                  }}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                    mode === "register"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Crear cuenta
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-3">
                {mode === "register" && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Nombre *
                      </label>
                      <input
                        type="text"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Ej. Jorge"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Apellido *
                      </label>
                      <input
                        type="text"
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Ej. Altamirano"
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Teléfono / WhatsApp
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+54 9 11..."
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Matrícula (opcional)
                      </label>
                      <input
                        type="text"
                        value={registrationNumber}
                        onChange={(e) => setRegistrationNumber(e.target.value)}
                        placeholder="Mat. Prof."
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Mail className="h-3.5 w-3.5 text-slate-500" />
                    Correo electrónico *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="profesional@estudio.com"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
                  />
                </div>

                {mode !== "forgot" && (
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <KeyRound className="h-3.5 w-3.5 text-slate-500" />
                        Contraseña *
                      </label>
                      {mode === "login" && (
                        <button
                          type="button"
                          onClick={() => {
                            setMode("forgot");
                            setError(null);
                            setInfo(null);
                          }}
                          className="text-[11px] font-semibold text-cyan-700 hover:underline"
                        >
                          ¿Olvidaste tu contraseña?
                        </button>
                      )}
                    </div>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-100"
                    />
                  </div>
                )}

                {mode === "forgot" && (
                  <p className="rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2 text-xs text-cyan-950">
                    Ingresá tu email y te enviaremos un enlace en español para elegir una nueva
                    contraseña.
                  </p>
                )}

                {error && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 space-y-2">
                    <p>{error}</p>
                    {needsEmailConfirm && email.trim() && (
                      <button
                        type="button"
                        disabled={resending}
                        onClick={() => void handleResend()}
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-red-800 border border-red-200 hover:bg-red-100 disabled:opacity-50"
                      >
                        {resending ? "Reenviando..." : "Reenviar correo de confirmación"}
                      </button>
                    )}
                  </div>
                )}

                {info && (
                  <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                    {info}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-bold text-white hover:bg-cyan-700 disabled:opacity-50 transition-colors"
                >
                  {mode === "forgot" ? (
                    <>
                      <Mail className="h-4 w-4" />
                      {submitting ? "Enviando enlace..." : "Enviar enlace de recuperación"}
                    </>
                  ) : mode === "login" ? (
                    <>
                      <LogIn className="h-4 w-4" />
                      {submitting ? "Ingresando..." : "Ingresar a mi cuenta"}
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" />
                      {submitting ? "Creando cuenta..." : "Crear cuenta gratuita"}
                    </>
                  )}
                </button>

                {mode === "forgot" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setError(null);
                      setInfo(null);
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    Volver a Iniciar sesión
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={resending || !email.trim()}
                    onClick={() => void handleResend()}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-cyan-800 hover:bg-cyan-50 hover:border-cyan-300 disabled:opacity-50 transition-colors"
                  >
                    {resending
                      ? "Reenviando correo en español..."
                      : "¿No confirmaste tu correo? Reenviar enlace de confirmación"}
                  </button>
                )}
              </form>

              <p className="text-center text-[11px] text-slate-500">
                También podés seguir usando la versión gratuita sin registrarte (con guardado local
                en tu dispositivo).
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
