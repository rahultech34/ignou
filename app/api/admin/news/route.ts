import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getNews, saveNews, NewsValidationError } from "@/lib/admin-data";
import { getAdminFromRequest } from "@/lib/auth";
import { NewsArticle } from "@/lib/types";
import { slugify } from "@/lib/slug";

export async function GET(request: NextRequest) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const news = await getNews();
    return NextResponse.json({ success: true, news });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to fetch news" },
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
    const saved = await saveNews({ ...body, slug: normalizedSlug });
    revalidatePath("/news");
    revalidatePath(`/news/${saved.slug}`);
    revalidatePath("/sitemap.xml");
    return NextResponse.json({ success: true, news: saved });
  } catch (e: unknown) {
    if (e instanceof NewsValidationError) {
      return NextResponse.json({ error: e.message }, { status: e.statusCode });
    }
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to save news" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  return POST(request);
}
