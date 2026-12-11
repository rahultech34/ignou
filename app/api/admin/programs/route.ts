import { NextRequest, NextResponse } from "next/server";
import { getPrograms, saveProgram } from "@/lib/admin-data";
import { getAdminFromRequest } from "@/lib/auth";
import { Program } from "@/lib/types";

export async function GET(request: NextRequest) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") as "ug" | "pg" | null;
    const programs = await getPrograms(type || undefined);
    return NextResponse.json({ success: true, programs });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to fetch programs" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Program;
    if (!body.title || !body.type) {
      return NextResponse.json({ error: "Title and type are required" }, { status: 400 });
    }
    const saved = await saveProgram(body);
    return NextResponse.json({ success: true, program: saved });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to save program" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  return POST(request);
}
