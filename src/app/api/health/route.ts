import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    { ok: true, service: "app-ruido-srt-85-12" },
    { status: 200 }
  );
}
