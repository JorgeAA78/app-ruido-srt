import { getServerEnv } from "@/config/env";
import { getSupabaseAdminClient } from "@/lib/supabaseServer";
import {
  buildConfirmSignupEmailHtml,
  sendResendEmail,
} from "@/services/emailService";
import { checkRateLimit, getClientIp } from "@/utils/rateLimiter";
import { sanitizeRedirectUrl } from "@/utils/urlSecurity";
import { NextRequest, NextResponse } from "next/server";

const GENERIC_RESEND_MSG =
  "Si el correo corresponde a una cuenta pendiente de confirmación, te enviamos un nuevo enlace en español.";

export async function POST(request: NextRequest) {
  try {
    const { resendApiKey, appUrl } = getServerEnv();
    const admin = getSupabaseAdminClient();

    if (!resendApiKey || !admin) {
      return NextResponse.json({ fallbackToSupabaseClient: true }, { status: 200 });
    }

    // Rate limit por IP (máx 4 reenvíos cada 10 min)
    const ipLimit = checkRateLimit(`auth:resend:ip:${getClientIp(request)}`, 4, 600_000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Demasiadas solicitudes de reenvío. Esperá unos minutos." },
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

    // Rate limit también por email objetivo (anti email-bombing)
    const emailLimit = checkRateLimit(`auth:resend:email:${email}`, 2, 300_000);
    if (!emailLimit.allowed) {
      return NextResponse.json(
        { error: "Ya enviamos un enlace recientemente a ese correo. Revisá tu bandeja o spam." },
        { status: 429, headers: { "Retry-After": String(emailLimit.retryAfterSeconds) } }
      );
    }

    // Verificar que el usuario EXISTA y esté PENDIENTE de confirmación (evita emitir magiclinks a cuentas ya confirmadas)
    const { data: usersData } = await admin.auth.admin.listUsers({
      page: 1,
      perPage: 1000,
    });
    const targetUser = usersData?.users?.find(
      (u) => u.email?.toLowerCase() === email
    );

    if (!targetUser || Boolean(targetUser.email_confirmed_at)) {
      // Respuesta genérica para evitar enumeración de correos registrados
      return NextResponse.json({ ok: true, message: GENERIC_RESEND_MSG }, { status: 200 });
    }

    const safeRedirectTo = sanitizeRedirectUrl(body?.redirectTo, appUrl);

    const { data, error } = await admin.auth.admin.generateLink({
      type: "magiclink",
      email,
      options: {
        redirectTo: safeRedirectTo,
      },
    });

    if (error || !data?.properties?.action_link) {
      console.error("[AuthResend] generateLink error:", error?.message);
      return NextResponse.json({ ok: true, message: GENERIC_RESEND_MSG }, { status: 200 });
    }

    await sendResendEmail({
      to: email,
      subject: "Confirmá tu correo en App Ruido Laboral (Res. S.R.T. N° 85/12)",
      html: buildConfirmSignupEmailHtml(data.properties.action_link),
    });

    return NextResponse.json({ ok: true, message: GENERIC_RESEND_MSG }, { status: 200 });
  } catch (error) {
    console.error("[AuthResend] Internal error:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: "No se pudo reenviar el correo en este momento." },
      { status: 500 }
    );
  }
}
