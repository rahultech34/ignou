import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getNewsById, saveNews, deleteNews, NewsValidationError } from "@/lib/admin-data";
import { getAdminFromRequest } from "@/lib/auth";
import { NewsArticle } from "@/lib/types";
import { slugify } from "@/lib/slug";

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
    const news = await getNewsById(id);
    if (!news) {
      return NextResponse.json({ error: "News not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, news });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to fetch news" },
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
    const body = (await request.json()) as NewsArticle;
    if (!body.title?.trim()) {
      return NextResponse.json({ error: "News title is required." }, { status: 400 });
    }
    const normalizedSlug = slugify(body.slug || body.title);
    if (!normalizedSlug) {
      return NextResponse.json(
        { error: "A valid URL slug (using letters, numbers, or hyphens) is required." },
        { status: 400 }
      );
    }
    const saved = await saveNews({ ...body, id, slug: normalizedSlug });
    revalidatePath("/news");
    revalidatePath(`/news/${saved.slug}`);
    revalidatePath("/sitemap.xml");
    return NextResponse.json({ success: true, news: saved });
  } catch (e: unknown) {
    if (e instanceof NewsValidationError) {
      return NextResponse.json({ error: e.message }, { status: e.statusCode });
    }
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to update news" },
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
    const deleted = await deleteNews(id);
    if (!deleted) {
      return NextResponse.json({ error: "News not found" }, { status: 404 });
    }
    revalidatePath("/news");
    revalidatePath("/sitemap.xml");
    return NextResponse.json({ success: true, message: "News deleted successfully" });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to delete news" },
      { status: 500 }
    );
  }
}
