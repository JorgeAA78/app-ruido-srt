"use client";

import type { UserProfilePayload } from "@/app/api/profile/route";
import { isSupabaseConfigured } from "@/config/env";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { Session, User } from "@supabase/supabase-js";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export interface RegisterUserParams {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  registrationNumber?: string;
}

interface AuthContextValue {
  supabaseEnabled: boolean;
  loading: boolean;
  user: User | null;
  profile: UserProfilePayload | null;
  session: Session | null;
  accessToken: string | null;
  authModalOpen: boolean;
  passwordRecoveryMode: boolean;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  getAuthHeaders: () => Record<string, string>;
  refreshProfile: () => Promise<void>;
  updateProfile: (
    patch: Partial<UserProfilePayload>
  ) => Promise<{ ok: boolean; error?: string }>;
  signIn: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; needsConfirmation?: boolean; error?: string }>;
  signUp: (
    params: RegisterUserParams
  ) => Promise<{ ok: boolean; needsConfirmation?: boolean; error?: string }>;
  resendConfirmation: (email: string) => Promise<{ ok: boolean; error?: string }>;
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; message?: string; error?: string }>;
  updatePassword: (newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const supabaseEnabled = isSupabaseConfigured();
  const [loading, setLoading] = useState(supabaseEnabled);
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfilePayload | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState(false);

  useEffect(() => {
    const client = getSupabaseBrowserClient();
    if (!client) {
      setLoading(false);
      return;
    }

    let active = true;

    const url = new URL(window.location.href);
    const authCode = url.searchParams.get("code");
    const isResetParam =
      url.searchParams.get("reset") === "1" ||
      window.location.hash.includes("type=recovery");
    const initSession = async () => {
      if (authCode) {
        await client.auth.exchangeCodeForSession(authCode).catch(() => {});
        url.searchParams.delete("code");
      }
      if (url.searchParams.has("reset")) {
        url.searchParams.delete("reset");
      }
      const { data } = await client.auth.getSession();
      if (!active) return;
      if (window.location.hash.includes("access_token=") || authCode || isResetParam) {
        window.history.replaceState({}, "", url.pathname + url.search);
      }
      setSession(data.session ?? null);
      setUser(data.session?.user ?? null);
      if (isResetParam && data.session) {
        setPasswordRecoveryMode(true);
        setAuthModalOpen(true);
      }
      setLoading(false);
    };

    void initSession();

    const { data: listener } = client.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession ?? null);
      setUser(nextSession?.user ?? null);
      if (event === "PASSWORD_RECOVERY") {
        setPasswordRecoveryMode(true);
        setAuthModalOpen(true);
      }
      if (!nextSession) {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const openAuthModal = useCallback(() => setAuthModalOpen(true), []);
  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setPasswordRecoveryMode(false);
  }, []);

  const getAuthHeaders = useCallback((): Record<string, string> => {
    if (!session?.access_token) return {};
    return { Authorization: `Bearer ${session.access_token}` };
  }, [session?.access_token]);

  const refreshProfile = useCallback(async () => {
    if (!session?.access_token) {
      setProfile(null);
      return;
    }
    try {
      const res = await fetch("/api/profile", {
        cache: "no-store",
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as { profile?: UserProfilePayload };
        if (data.profile) setProfile(data.profile);
      }
    } catch {
      // Silencioso en modo offline
    }
  }, [session?.access_token]);

  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfilePayload>) => {
      if (!session?.access_token) {
        return { ok: false, error: "Iniciá sesión para guardar tu perfil." };
      }
      try {
        const res = await fetch("/api/profile", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify(patch),
        });
        const data = (await res.json()) as {
          profile?: UserProfilePayload;
          error?: string;
        };
        if (!res.ok) {
          return { ok: false, error: data.error || "No se pudo guardar el perfil." };
        }
        if (data.profile) setProfile(data.profile);
        return { ok: true };
      } catch {
        return { ok: false, error: "Error de conexión al guardar el perfil." };
      }
    },
    [session?.access_token]
  );

  const signIn = useCallback(async (email: string, password: string) => {
    const client = getSupabaseBrowserClient();
    if (!client) {
      return { ok: false, error: "El servicio de cuentas no está disponible en este entorno." };
    }
    const { error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      const needsConfirmation = error.message.toLowerCase().includes("email not confirmed");
      return { ok: false, needsConfirmation, error: translateAuthError(error.message) };
    }
    setAuthModalOpen(false);
    return { ok: true };
  }, []);

  const signUp = useCallback(async (params: RegisterUserParams) => {
    const client = getSupabaseBrowserClient();
    if (!client) {
      return { ok: false, error: "El servicio de cuentas no está disponible en este entorno." };
    }
    const redirectUrl =
      typeof window !== "undefined" ? `${window.location.origin}/` : undefined;

    try {
      const apiRes = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: params.email.trim(),
          password: params.password,
          firstName: params.firstName.trim(),
          lastName: params.lastName.trim(),
          phone: params.phone?.trim() ?? "",
          registrationNumber: params.registrationNumber?.trim() ?? "",
          redirectTo: redirectUrl,
        }),
      });
      const apiData = (await apiRes.json()) as {
        ok?: boolean;
        needsConfirmation?: boolean;
        fallbackToSupabaseClient?: boolean;
        error?: string;
      };

      if (!apiData.fallbackToSupabaseClient) {
        if (!apiRes.ok) {
          return { ok: false, error: apiData.error || "No se pudo crear la cuenta." };
        }
        return { ok: true, needsConfirmation: Boolean(apiData.needsConfirmation) };
      }
    } catch {
      // Fallback al flujo cliente estándar de Supabase
    }

    const { data, error } = await client.auth.signUp({
      email: params.email.trim(),
      password: params.password,
      options: {
        emailRedirectTo: redirectUrl,
        data: {
          first_name: params.firstName.trim(),
          last_name: params.lastName.trim(),
        },
      },
    });
    if (error) {
      const needsConfirmation = error.message.toLowerCase().includes("email not confirmed");
      return { ok: false, needsConfirmation, error: translateAuthError(error.message) };
    }
    if (data.session) {
      setAuthModalOpen(false);
      return { ok: true, needsConfirmation: false };
    }
    return { ok: true, needsConfirmation: true };
  }, []);

  const resendConfirmation = useCallback(async (email: string) => {
    const client = getSupabaseBrowserClient();
    if (!client) {
      return { ok: false, error: "El servicio de cuentas no está disponible en este entorno." };
    }
    const redirectUrl =
      typeof window !== "undefined" ? `${window.location.origin}/` : undefined;

    try {
      const apiRes = await fetch("/api/auth/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          redirectTo: redirectUrl,
        }),
      });
      const apiData = (await apiRes.json()) as {
        ok?: boolean;
        fallbackToSupabaseClient?: boolean;
        error?: string;
      };

      if (!apiData.fallbackToSupabaseClient) {
        if (!apiRes.ok) {
          return { ok: false, error: apiData.error || "No se pudo reenviar el correo." };
        }
        return { ok: true };
      }
    } catch {
      // Fallback al flujo cliente de Supabase
    }

    const { error } = await client.auth.resend({
      type: "signup",
      email: email.trim(),
      options: redirectUrl ? { emailRedirectTo: redirectUrl } : undefined,
    });
    if (error) {
      return { ok: false, error: translateAuthError(error.message) };
    }
    return { ok: true };
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    const client = getSupabaseBrowserClient();
    if (!client) {
      return { ok: false, error: "El servicio de cuentas no está disponible en este entorno." };
    }
    const redirectUrl =
      typeof window !== "undefined" ? `${window.location.origin}/` : undefined;

    try {
      const apiRes = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          redirectTo: redirectUrl,
        }),
      });
      const apiData = (await apiRes.json()) as {
        ok?: boolean;
        message?: string;
        fallbackToSupabaseClient?: boolean;
        error?: string;
      };

      if (!apiData.fallbackToSupabaseClient) {
        if (!apiRes.ok) {
          return { ok: false, error: apiData.error || "No se pudo enviar el correo de recuperación." };
        }
        return {
          ok: true,
          message:
            apiData.message ||
            "Si el correo está registrado, te enviamos un enlace en español para restablecer tu contraseña.",
        };
      }
    } catch {
      // Fallback al flujo cliente de Supabase
    }

    const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: redirectUrl ? `${redirectUrl}?reset=1` : undefined,
    });
    if (error) {
      return { ok: false, error: translateAuthError(error.message) };
    }
    return {
      ok: true,
      message: "Te enviamos un enlace para restablecer tu contraseña. Revisá tu correo.",
    };
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    const client = getSupabaseBrowserClient();
    if (!client) {
      return { ok: false, error: "El servicio de cuentas no está disponible en este entorno." };
    }
    if (newPassword.length < 6) {
      return { ok: false, error: "La nueva contraseña debe tener al menos 6 caracteres." };
    }
    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) {
      return { ok: false, error: translateAuthError(error.message) };
    }
    setPasswordRecoveryMode(false);
    return { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    const client = getSupabaseBrowserClient();
    if (!client) return;
    await client.auth.signOut();
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        supabaseEnabled,
        loading,
        user,
        profile,
        session,
        accessToken: session?.access_token ?? null,
        authModalOpen,
        passwordRecoveryMode,
        openAuthModal,
        closeAuthModal,
        getAuthHeaders,
        refreshProfile,
        updateProfile,
        signIn,
        signUp,
        resendConfirmation,
        requestPasswordReset,
        updatePassword,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

function translateAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Email o contraseña incorrectos.";
  }
  if (lower.includes("email not confirmed")) {
    return "Confirmá tu correo electrónico desde el enlace que te enviamos antes de ingresar.";
  }
  if (lower.includes("user already registered")) {
    return "Ese email ya está registrado. Probá iniciar sesión.";
  }
  if (lower.includes("password should be at least")) {
    return "La contraseña debe tener al menos 6 caracteres.";
  }
  return message;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth debe utilizarse dentro de AuthProvider");
  }
  return ctx;
}
