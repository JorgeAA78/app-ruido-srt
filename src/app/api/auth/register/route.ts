import { getServerEnv } from "@/config/env";
import { getSupabaseAdminClient } from "@/lib/supabaseServer";
import {
  buildConfirmSignupEmailHtml,
  sendResendEmail,
} from "@/services/emailService";
import { checkRateLimit, getClientIp } from "@/utils/rateLimiter";
import { sanitizeRedirectUrl } from "@/utils/urlSecurity";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { resendApiKey, appUrl } = getServerEnv();
    const admin = getSupabaseAdminClient();

    if (!resendApiKey || !admin) {
      return NextResponse.json({ fallbackToSupabaseClient: true }, { status: 200 });
    }

    // Rate limit anti-spam / anti-abuso de cuota Resend (máx 5 registros cada 10 min por IP)
    const ipLimit = checkRateLimit(`auth:register:ip:${getClientIp(request)}`, 5, 600_000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Demasiados intentos de registro. Esperá unos minutos antes de reintentar." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSeconds) } }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      email?: unknown;
      password?: unknown;
      redirectTo?: unknown;
      firstName?: unknown;
      lastName?: unknown;
      phone?: unknown;
      registrationNumber?: unknown;
    } | null;

    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const firstName = typeof body?.firstName === "string" ? body.firstName.trim().slice(0, 80) : "";
    const lastName = typeof body?.lastName === "string" ? body.lastName.trim().slice(0, 80) : "";
    const phone = typeof body?.phone === "string" ? body.phone.trim().slice(0, 40) : "";
    const registrationNumber =
      typeof body?.registrationNumber === "string"
        ? body.registrationNumber.trim().slice(0, 60)
        : "";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return NextResponse.json(
        { error: "Ingresá un correo electrónico válido." },
        { status: 400 }
      );
    }

    if (password.length < 6 || password.length > 128) {
      return NextResponse.json(
        { error: "La contraseña debe tener entre 6 y 128 caracteres." },
        { status: 400 }
      );
    }

    const safeRedirectTo = sanitizeRedirectUrl(body?.redirectTo, appUrl);

    const { data, error } = await admin.auth.admin.generateLink({
      type: "signup",
      email,
      password,
      options: {
        redirectTo: safeRedirectTo,
        data: {
          first_name: firstName,
          last_name: lastName,
        },
      },
    });

    if (error) {
      const lower = error.message.toLowerCase();
      if (lower.includes("already") || lower.includes("exists")) {
        return NextResponse.json(
          { error: "Ese email ya está registrado. Probá iniciar sesión o reenviar confirmación." },
          { status: 409 }
        );
      }
      console.error("[AuthRegister] Supabase error:", error.message);
      return NextResponse.json(
        { error: "No se pudo completar el registro. Revisá los datos ingresados." },
        { status: 400 }
      );
    }

    const actionLink = data?.properties?.action_link;
    const createdUserId = data?.user?.id;
    if (!actionLink) {
      return NextResponse.json(
        { error: "No se pudo generar el enlace de confirmación." },
        { status: 500 }
      );
    }

    if (createdUserId) {
      await admin.from("user_profiles").upsert(
        {
          user_id: createdUserId,
          first_name: firstName,
          last_name: lastName,
          email,
          phone,
          registration_number: registrationNumber,
        },
        { onConflict: "user_id" }
      );
    }

    await sendResendEmail({
      to: email,
      subject: "Confirmá tu correo en App Ruido Laboral (Res. S.R.T. N° 85/12)",
      html: buildConfirmSignupEmailHtml(actionLink),
    });

    return NextResponse.json(
      { ok: true, needsConfirmation: true },
      { status: 200 }
    );
  } catch (error) {
    console.error("[AuthRegister] Internal error:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: "No se pudo enviar el correo de confirmación en este momento." },
      { status: 500 }
    );
  }
}
