import { NextRequest, NextResponse } from "next/server";
import { getDashboardStats, getDatabaseStatus } from "@/lib/admin-data";
import { getAdminFromRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [stats, database] = await Promise.all([
      getDashboardStats(),
      getDatabaseStatus(),
    ]);
    return NextResponse.json({ success: true, stats, database });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to load stats" },
      { status: 500 }
    );
  }
}
