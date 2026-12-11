import { NextResponse } from "next/server";
import { getDynamicNavigationMenu } from "@/lib/navigation";

export async function GET() {
  try {
    const navigation = await getDynamicNavigationMenu();
    return NextResponse.json(
      { success: true, navigation },
      {
        headers: {
          "Cache-Control": "no-store, max-age=0",
        },
      }
    );
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to load navigation" },
      { status: 500 }
    );
  }
}
