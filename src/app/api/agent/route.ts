import { askStrictNoiseAgent } from "@/services/strictAiAgent";
import { resolveRequestSubscription } from "@/services/subscriptionService";
import { checkRateLimit, getClientIp } from "@/utils/rateLimiter";
import { isActiveProSession } from "@/utils/subscriptionToken";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    // 1) Control estricto de suscripción Pro en servidor
    const { session, userId } = await resolveRequestSubscription(request);
    if (!isActiveProSession(session)) {
      return NextResponse.json(
        {
          error:
            "El Agente de IA Normativo es exclusivo para suscriptores del Plan Pro. Activá tu suscripción para consultar con citas exactas de la Res. S.R.T. N° 85/12 y Guía Práctica N° 2.",
          requiresUpgrade: true,
        },
        { status: 403 }
      );
    }

    // 2) Rate limiting por usuario/IP (protege cuota de Gemini contra scripts o abuso)
    const identityKey = userId ? `agent:user:${userId}` : `agent:ip:${getClientIp(request)}`;
    const perMinute = checkRateLimit(`${identityKey}:1m`, 15, 60_000);
    const perHour = checkRateLimit(`${identityKey}:1h`, 120, 3_600_000);
    if (!perMinute.allowed || !perHour.allowed) {
      const retry = Math.max(perMinute.retryAfterSeconds, perHour.retryAfterSeconds);
      return NextResponse.json(
        {
          error: `Demasiadas consultas seguidas al Agente IA. Esperá ${retry} segundos antes de volver a intentar.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(retry) },
        }
      );
    }

    const body = (await request.json().catch(() => null)) as {
      question?: unknown;
      contextFieldNumber?: unknown;
    } | null;

    if (!body || typeof body.question !== "string" || body.question.trim().length === 0) {
      return NextResponse.json(
        { error: "Debe enviar una pregunta válida." },
        { status: 400 }
      );
    }

    if (body.question.length > 1000) {
      return NextResponse.json(
        { error: "La consulta excede el límite permitido (1000 caracteres)." },
        { status: 400 }
      );
    }

    const contextField =
      typeof body.contextFieldNumber === "number" &&
      Number.isInteger(body.contextFieldNumber) &&
      body.contextFieldNumber >= 1 &&
      body.contextFieldNumber <= 42
        ? body.contextFieldNumber
        : undefined;

    const result = await askStrictNoiseAgent(body.question, contextField);
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "No se pudo procesar la consulta en este momento." },
      { status: 500 }
    );
  }
}
