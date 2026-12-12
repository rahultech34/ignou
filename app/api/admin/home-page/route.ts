import { NextRequest, NextResponse } from "next/server";
import { getAdminFromRequest } from "@/lib/auth";
import { getHomePageData, saveHomePageData } from "@/lib/admin-data";

export async function GET(request: NextRequest) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const data = await getHomePageData();
    return NextResponse.json({ success: true, data, homePage: data });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to fetch home page data" },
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
    const text = await request.text();
    const body = text ? JSON.parse(text) : {};
    const updated = await saveHomePageData(body);
    return NextResponse.json({ success: true, data: updated, homePage: updated });
  } catch (e: unknown) {
    console.error("[api/home-page] Error saving:", e);
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to save home page data" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  return POST(request);
}
