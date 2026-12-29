import { getAuthenticatedSupabaseUser } from "@/lib/supabaseServer";
import { NextRequest, NextResponse } from "next/server";

export interface UserProfilePayload {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dniCuit: string;
  registrationNumber: string;
  professionTitle: string;
  companyName: string;
  province: string;
}

function cleanStr(val: unknown, maxLen = 120): string {
  return typeof val === "string" ? val.trim().slice(0, maxLen) : "";
}

export async function GET(request: NextRequest) {
  try {
    const auth = await getAuthenticatedSupabaseUser(request);
    if (!auth) {
      return NextResponse.json({ error: "No autenticado." }, { status: 401 });
    }

    const { data, error } = await auth.client
      .from("user_profiles")
      .select(
        "first_name, last_name, email, phone, dni_cuit, registration_number, profession_title, company_name, province"
      )
      .eq("user_id", auth.user.id)
      .maybeSingle();

    if (error) {
      console.error("[Profile GET] Supabase error:", error.message);
      return NextResponse.json({ error: "No se pudo obtener el perfil." }, { status: 500 });
    }

    const profile: UserProfilePayload = {
      firstName: data?.first_name ?? (auth.user.user_metadata?.first_name as string) ?? "",
      lastName: data?.last_name ?? (auth.user.user_metadata?.last_name as string) ?? "",
      email: data?.email || auth.user.email || "",
      phone: data?.phone ?? "",
      dniCuit: data?.dni_cuit ?? "",
      registrationNumber: data?.registration_number ?? "",
      professionTitle: data?.profession_title ?? "",
      companyName: data?.company_name ?? "",
      province: data?.province ?? "",
    };

    return NextResponse.json({ profile }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Error consultando el perfil." }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const auth = await getAuthenticatedSupabaseUser(request);
    if (!auth) {
      return NextResponse.json({ error: "No autenticado." }, { status: 401 });
    }

    const body = (await request.json().catch(() => null)) as Partial<UserProfilePayload> | null;
    if (!body) {
      return NextResponse.json({ error: "Datos de perfil inválidos." }, { status: 400 });
    }

    const row = {
      user_id: auth.user.id,
      first_name: cleanStr(body.firstName, 80),
      last_name: cleanStr(body.lastName, 80),
      email: auth.user.email || cleanStr(body.email, 254),
      phone: cleanStr(body.phone, 40),
      dni_cuit: cleanStr(body.dniCuit, 30),
      registration_number: cleanStr(body.registrationNumber, 60),
      profession_title: cleanStr(body.professionTitle, 100),
      company_name: cleanStr(body.companyName, 120),
      province: cleanStr(body.province, 80),
    };

    const { error } = await auth.client
      .from("user_profiles")
      .upsert(row, { onConflict: "user_id" });

    if (error) {
      console.error("[Profile PUT] Supabase error:", error.message);
      return NextResponse.json({ error: "No se pudo guardar el perfil." }, { status: 500 });
    }

    const profile: UserProfilePayload = {
      firstName: row.first_name,
      lastName: row.last_name,
      email: row.email,
      phone: row.phone,
      dniCuit: row.dni_cuit,
      registrationNumber: row.registration_number,
      professionTitle: row.profession_title,
      companyName: row.company_name,
      province: row.province,
    };

    return NextResponse.json({ profile }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Error guardando el perfil." }, { status: 500 });
  }
}
