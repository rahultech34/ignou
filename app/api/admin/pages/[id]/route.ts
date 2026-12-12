import { NextRequest, NextResponse } from "next/server";
import { getAdminFromRequest } from "@/lib/auth";
import {
  deleteCmsPage,
  getCmsPageById,
  saveCmsPage,
  softDeleteOrDeleteCmsPage,
} from "@/lib/admin-data";
import { CmsPage } from "@/lib/types";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const page = await getCmsPageById(id);
    if (!page) {
      return NextResponse.json({ error: "Page not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, page });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to fetch page" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = (await request.json()) as CmsPage;
    if (!body.title?.trim()) {
      return NextResponse.json(
        { error: "Page title is required." },
        { status: 400 }
      );
    }
    const saved = await saveCmsPage({
      ...body,
      id,
      isDeleted: body.isDeleted === true,
    });
    return NextResponse.json({ success: true, page: saved });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to update page" },
      { status: 500 }
    );
  }
}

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
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode");

    if (mode === "reset") {
      const reset = await deleteCmsPage(id);
      if (!reset) {
        return NextResponse.json(
          { error: "No saved override found to reset." },
          { status: 404 }
        );
      }
      return NextResponse.json({
        success: true,
        mode: "reset",
        message: "Page restored to default template.",
      });
    }

    const result = await softDeleteOrDeleteCmsPage(id);
    if (!result.deleted) {
      return NextResponse.json(
        { error: "Page not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({
      success: true,
      mode: result.mode,
      message:
        result.mode === "hard"
          ? "Custom page permanently deleted."
          : "Page deleted and removed from site & navigation.",
    });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to delete page" },
      { status: 500 }
    );
  }
}
