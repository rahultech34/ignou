import { NextRequest, NextResponse } from "next/server";
import { getAdminFromRequest } from "@/lib/auth";
import { getCmsPages, saveCmsPage } from "@/lib/admin-data";
import {
  isRemovedOnlineOrMbaRoute,
  normalizeCmsRoute,
  routeToCmsId,
} from "@/lib/cms-pages";
import { CmsPage, CmsPageGroup } from "@/lib/types";

const RESERVED_PREFIXES = [
  "/admin",
  "/api",
  "/uploads",
  "/blogs",
  "/news",
  "/programs",
  "/ug-programs",
  "/pg-programs",
  "/courses",
];

function isReservedRoute(route: string): boolean {
  const lower = route.toLowerCase();
  if (lower === "/") return true;
  return RESERVED_PREFIXES.some(
    (prefix) => lower === prefix || lower.startsWith(`${prefix}/`)
  );
}

export async function GET(request: NextRequest) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const group = searchParams.get("group");
    let pages = await getCmsPages();
    if (group && group !== "all") {
      pages = pages.filter((p) => p.group === group);
    }
    return NextResponse.json({ success: true, pages });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to fetch pages" },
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
    const body = (await request.json()) as Partial<CmsPage>;
    if (!body.title?.trim()) {
      return NextResponse.json(
        { error: "Page title is required." },
        { status: 400 }
      );
    }

    const group: CmsPageGroup = body.group || "custom";
    const normalizedRoute = normalizeCmsRoute(
      body.route || body.title,
      group
    );

    if (!normalizedRoute || isReservedRoute(normalizedRoute) || isRemovedOnlineOrMbaRoute(normalizedRoute)) {
      return NextResponse.json(
        {
          error:
            "That URL route is reserved by system routes (/admin, /api, /blogs, /programs, etc.). Please choose another slug.",
        },
        { status: 400 }
      );
    }

    const id = body.id || routeToCmsId(normalizedRoute);

    // Prevent accidental overwrite when creating a brand-new page with an existing active route
    const existingPages = await getCmsPages();
    const collision = existingPages.find(
      (p) =>
        p.route.toLowerCase() === normalizedRoute.toLowerCase() &&
        !p.isDeleted
    );
    if (collision) {
      return NextResponse.json(
        {
          error: `A page already exists at "${normalizedRoute}" (${collision.navLabel || collision.title}). Please edit that page instead or pick a different URL.`,
        },
        { status: 409 }
      );
    }

    const saved = await saveCmsPage({
      ...(body as CmsPage),
      id,
      key: body.key || id,
      route: normalizedRoute,
      group,
      title: body.title.trim(),
      navLabel: (body.navLabel || body.title).trim(),
      defaultCourse: body.defaultCourse || "IGNOU",
      metaTitle: (body.metaTitle || body.title).trim(),
      metaDescription: (body.metaDescription || "").trim(),
      heroIntro: Array.isArray(body.heroIntro) ? body.heroIntro : [],
      sections: Array.isArray(body.sections) ? body.sections : [],
      customSections: Array.isArray(body.customSections)
        ? body.customSections
        : [],
      faqs: Array.isArray(body.faqs) ? body.faqs : [],
      status: body.status === "draft" ? "draft" : "published",
    });

    return NextResponse.json({ success: true, page: saved });
  } catch (e: unknown) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Failed to save page" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  return POST(request);
}
