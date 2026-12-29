import { getSupabaseAdminClient } from "@/lib/supabaseServer";
import { resolveRequestSubscription } from "@/services/subscriptionService";
import { formatCuit } from "@/utils/formatters";
import { checkRateLimit, getClientIp } from "@/utils/rateLimiter";
import {
  encodeSubscriptionToken,
  isActiveProSession,
  SUBSCRIPTION_COOKIE_NAME,
  UnlockedReportRecord,
} from "@/utils/subscriptionToken";
import { NextRequest, NextResponse } from "next/server";

/**
 * Endpoint protegido para desbloquear la descarga limpia (PDF sin marca + Excel) de un informe
 * específico usando 1 crédito del plan "Por 1 Informe ($10.000)".
 *
 * Reglas anti-abuso:
 * - Si es suscriptor Pro (Mensual/Anual): siempre habilitado sin consumir créditos.
 * - Exige C.U.I.T. válido de 11 dígitos y Razón Social (evita descargas en blanco).
 * - Si el C.U.I.T. ya fue desbloqueado previamente por esta cuenta: permite re-descargar gratis
 *   (por ejemplo si corrigió una medición o fecha) SIN consumir otro crédito.
 * - Si el C.U.I.T. es nuevo y tiene `reportCredits >= 1`: descuenta 1 crédito y lo bloquea
 *   permanentemente a ese C.U.I.T. en `public.unlocked_reports`.
 * - Si no tiene créditos disponibles para ese nuevo C.U.I.T.: devuelve HTTP 403 (`requiresUpgrade`).
 */
export async function POST(request: NextRequest) {
  try {
    const ipLimit = checkRateLimit(`unlock:ip:${getClientIp(request)}`, 20, 600_000);
    if (!ipLimit.allowed) {
      return NextResponse.json(
        { error: "Demasiados intentos. Esperá unos minutos." },
        { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSeconds) } }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      protocolId?: unknown;
      cuit?: unknown;
      razonSocial?: unknown;
    } | null;

    const protocolId =
      typeof body?.protocolId === "string" ? body.protocolId.trim().slice(0, 100) : "";
    const rawCuit = typeof body?.cuit === "string" ? body.cuit.trim() : "";
    const cuitNormalized = rawCuit.replace(/\D/g, "");
    const razonSocial =
      typeof body?.razonSocial === "string" ? body.razonSocial.trim().slice(0, 180) : "";

    if (cuitNormalized.length !== 11 || !razonSocial) {
      return NextResponse.json(
        {
          error:
            "Antes de descargar el informe sin marca de agua debés completar una Razón Social y un C.U.I.T. válido de 11 dígitos en la Hoja 1/3.",
        },
        { status: 400 }
      );
    }

    const { session, userId } = await resolveRequestSubscription(request);

    // 1) Suscriptores Pro (Mensual / Anual): acceso ilimitado
    if (isActiveProSession(session)) {
      return NextResponse.json(
        {
          unlocked: true,
          alreadyUnlocked: true,
          remainingCredits: session.reportCredits,
          unlockedReports: session.unlockedReports,
        },
        { status: 200 }
      );
    }

    // 2) ¿Este C.U.I.T. ya fue desbloqueado anteriormente por el usuario?
    const existingUnlock = session.unlockedReports.find(
      (r) => r.cuitNormalized === cuitNormalized
    );
    if (existingUnlock) {
      return NextResponse.json(
        {
          unlocked: true,
          alreadyUnlocked: true,
          remainingCredits: session.reportCredits,
          unlockedReports: session.unlockedReports,
        },
        { status: 200 }
      );
    }

    // 3) Verificar si tiene al menos 1 crédito disponible
    if (session.reportCredits <= 0) {
      const previous = session.unlockedReports[0];
      const previousHint = previous
        ? ` Tu crédito anterior ya fue utilizado para ${previous.razonSocial} (C.U.I.T. ${previous.cuitFormatted}).`
        : "";
      return NextResponse.json(
        {
          error: `No tenés créditos disponibles para descargar un informe nuevo sin marca de agua.${previousHint} Adquirí otro crédito "Por 1 Informe" ($10.000) o pasate al Abono Mensual ilimitado ($20.000).`,
          requiresUpgrade: true,
        },
        { status: 403 }
      );
    }

    const newRecord: UnlockedReportRecord = {
      protocolId: protocolId || `prot-${cuitNormalized}`,
      cuitNormalized,
      cuitFormatted: formatCuit(cuitNormalized),
      razonSocial,
      unlockedAt: new Date().toISOString(),
    };

    const nextCredits = Math.max(0, session.reportCredits - 1);
    const nextUnlocked = [newRecord, ...session.unlockedReports];

    // 4) Persistir atómicamente en Supabase (usuarios logueados)
    if (userId) {
      const admin = getSupabaseAdminClient();
      if (!admin) {
        return NextResponse.json(
          { error: "Servicio de base de datos no disponible." },
          { status: 503 }
        );
      }

      const { error: insertErr } = await admin.from("unlocked_reports").insert({
        user_id: userId,
        protocol_id: newRecord.protocolId,
        cuit_normalized: newRecord.cuitNormalized,
        cuit_formatted: newRecord.cuitFormatted,
        razon_social: newRecord.razonSocial,
      });

      if (insertErr && insertErr.code !== "23505") {
        console.error("[ReportUnlock] Insert error:", insertErr.message);
        return NextResponse.json(
          { error: "No se pudo registrar el desbloqueo del informe." },
          { status: 500 }
        );
      }

      // Descontar el crédito solo si se insertó (no si ya existía por carrera)
      if (!insertErr) {
        await admin
          .from("user_subscriptions")
          .update({ report_credits: nextCredits })
          .eq("user_id", userId);
      }

      return NextResponse.json(
        {
          unlocked: true,
          alreadyUnlocked: Boolean(insertErr),
          remainingCredits: nextCredits,
          unlockedReports: nextUnlocked,
        },
        { status: 200 }
      );
    }

    // 5) Modo cookie firmada (usuarios invitados en prueba local)
    const updatedSession = {
      ...session,
      reportCredits: nextCredits,
      unlockedReports: nextUnlocked,
    };
    const res = NextResponse.json(
      {
        unlocked: true,
        alreadyUnlocked: false,
        remainingCredits: nextCredits,
        unlockedReports: nextUnlocked,
      },
      { status: 200 }
    );
    res.cookies.set(SUBSCRIPTION_COOKIE_NAME, encodeSubscriptionToken(updatedSession), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: "Error procesando el desbloqueo del informe." },
      { status: 500 }
    );
  }
}
