import { getServerEnv } from "@/config/env";
import { getSupabaseAdminClient } from "@/lib/supabaseServer";
import {
  buildResetPasswordEmailHtml,
  sendResendEmail,
} from "@/services/emailService";
import { checkRateLimit, getClientIp } from "@/utils/rateLimiter";
import { sanitizeRedirectUrl } from "@/utils/urlSecurity";
import { NextRequest, NextResponse } from "next/server";

const GENERIC_RESET_MSG =
  "Si el correo está registrado en App Ruido Laboral, te enviamos un enlace en español para restablecer tu contraseña.";

export async function POST(request: NextRequest) {
  try {
    const { resendApiKey, appUrl } = getServerEnv();
    const admin = getSupabaseAdminClient();

    if (!resendApiKey || !admin) {
      return NextResponse.json({ fallbackToSupabaseClient: true }, { status: 200 });
    }

    // Rate limit por IP (máx 5 solicitudes cada 10 min)
    const ipLimit = checkRateLimit(`auth:reset:ip:${getClientIp(request)}`, 5, 600_000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Demasiadas solicitudes de recuperación. Esperá unos minutos." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSeconds) } }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      email?: unknown;
      redirectTo?: unknown;
    } | null;

    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return NextResponse.json(
        { error: "Ingresá un correo electrónico válido." },
        { status: 400 }
      );
    }

    // Rate limit por correo destino (anti email-bombing)
    const emailLimit = checkRateLimit(`auth:reset:email:${email}`, 2, 300_000);
    if (!emailLimit.allowed) {
      return NextResponse.json(
        { error: "Ya enviamos un correo de recuperación hace poco. Revisá tu bandeja o spam." },
        { status: 429, headers: { "Retry-After": String(emailLimit.retryAfterSeconds) } }
      );
    }

    const safeOrigin = sanitizeRedirectUrl(body?.redirectTo, appUrl).replace(/\/$/, "");
    const safeRedirectTo = `${safeOrigin}/?reset=1`;

    const { data, error } = await admin.auth.admin.generateLink({
      type: "recovery",
      email,
      options: {
        redirectTo: safeRedirectTo,
      },
    });

    // Respuesta genérica si el usuario no existe (anti enumeración de cuentas)
    if (error || !data?.properties?.action_link) {
      return NextResponse.json({ ok: true, message: GENERIC_RESET_MSG }, { status: 200 });
    }

    await sendResendEmail({
      to: email,
      subject: "Restablecé tu contraseña en App Ruido Laboral (Res. S.R.T. N° 85/12)",
      html: buildResetPasswordEmailHtml(data.properties.action_link),
    });

    return NextResponse.json({ ok: true, message: GENERIC_RESET_MSG }, { status: 200 });
  } catch (error) {
    console.error("[AuthReset] Internal error:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: "No se pudo procesar la recuperación de contraseña en este momento." },
      { status: 500 }
    );
  }
}
