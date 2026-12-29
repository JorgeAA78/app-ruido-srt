import { getEntitlements } from "@/config/plans";
import { NoiseProtocol } from "@/features/protocol/types";
import { getAuthenticatedSupabaseUser } from "@/lib/supabaseServer";
import {
  deleteStoredProtocol,
  deleteSupabaseProtocol,
  listStoredProtocols,
  listSupabaseProtocols,
  saveStoredProtocol,
  saveSupabaseProtocol,
} from "@/services/protocolRepository";
import { getRequestPlanTier } from "@/services/subscriptionService";
import { NextRequest, NextResponse } from "next/server";

const MAX_PROTOCOL_BODY_BYTES = 2 * 1024 * 1024; // 2 MB máximo por protocolo

export async function GET(request: NextRequest) {
  try {
    const auth = await getAuthenticatedSupabaseUser(request);
    if (auth) {
      const protocols = await listSupabaseProtocols(auth.client);
      return NextResponse.json(
        { protocols, storageMode: "supabase_cloud" },
        { status: 200 }
      );
    }

    const protocols = await listStoredProtocols();
    return NextResponse.json(
      { protocols, storageMode: "local_device" },
      { status: 200 }
    );
  } catch (error) {
    console.error("[Protocols GET] Error:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: "No se pudo obtener el listado de protocolos." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody, "utf8") > MAX_PROTOCOL_BODY_BYTES) {
      return NextResponse.json(
        { error: "El tamaño del protocolo supera el límite permitido (2 MB)." },
        { status: 413 }
      );
    }

    const body = JSON.parse(rawBody) as { protocol?: NoiseProtocol };
    if (
      !body?.protocol ||
      typeof body.protocol.id !== "string" ||
      body.protocol.id.length === 0 ||
      body.protocol.id.length > 100 ||
      !Array.isArray(body.protocol.measurements)
    ) {
      return NextResponse.json(
        { error: "Falta el objeto de protocolo válido." },
        { status: 400 }
      );
    }

    const auth = await getAuthenticatedSupabaseUser(request);
    const planTier = await getRequestPlanTier(request);
    const entitlements = getEntitlements(planTier);

    if (entitlements.maxSavedProtocols !== null) {
      const existing = auth
        ? await listSupabaseProtocols(auth.client)
        : await listStoredProtocols();
      const alreadyExists = existing.some((p) => p.id === body.protocol!.id);
      if (!alreadyExists && existing.length >= entitlements.maxSavedProtocols) {
        return NextResponse.json(
          {
            error: `El Plan Gratuito permite guardar hasta ${entitlements.maxSavedProtocols} expediente en historial. Pasate al Plan Pro para guardar protocolos ilimitados.`,
            requiresUpgrade: true,
          },
          { status: 403 }
        );
      }
    }

    if (
      entitlements.maxPointsPerProtocol !== null &&
      body.protocol.measurements.length > entitlements.maxPointsPerProtocol
    ) {
      return NextResponse.json(
        {
          error: `El Plan Gratuito permite hasta ${entitlements.maxPointsPerProtocol} puntos de medición por protocolo. Pasate al Plan Pro para puntos ilimitados.`,
          requiresUpgrade: true,
        },
        { status: 403 }
      );
    }

    if (auth) {
      const saved = await saveSupabaseProtocol(auth.client, auth.user.id, body.protocol);
      return NextResponse.json(
        { protocol: saved, storageMode: "supabase_cloud" },
        { status: 200 }
      );
    }

    const saved = await saveStoredProtocol(body.protocol);
    return NextResponse.json(
      { protocol: saved, storageMode: "local_device" },
      { status: 200 }
    );
  } catch (error) {
    console.error("[Protocols POST] Error:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { error: "No se pudo guardar el protocolo." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim();
    if (!id || id.length > 100) {
      return NextResponse.json({ error: "Falta el parámetro id válido." }, { status: 400 });
    }

    const auth = await getAuthenticatedSupabaseUser(request);
    if (auth) {
      const removed = await deleteSupabaseProtocol(auth.client, id);
      return NextResponse.json(
        { removed, storageMode: "supabase_cloud" },
        { status: 200 }
      );
    }

    const removed = await deleteStoredProtocol(id);
    return NextResponse.json(
      { removed, storageMode: "local_device" },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "No se pudo eliminar el protocolo." },
      { status: 500 }
    );
  }
}
