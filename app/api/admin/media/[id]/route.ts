import { NextRequest, NextResponse } from "next/server";
import { getAdminFromRequest } from "@/lib/auth";
import { deleteMediaItem } from "@/lib/admin-data";
import { deleteMediaFile } from "@/lib/media-storage";

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const deleted = await deleteMediaItem(id);

    await deleteMediaFile(id);

    if (deleted) {
      return NextResponse.json({ success: true, message: "Media deleted" });
    }
    return NextResponse.json({ error: "Media item not found" }, { status: 404 });
  } catch (error: unknown) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete media" },
      { status: 500 }
    );
  }
}
