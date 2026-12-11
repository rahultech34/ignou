import { COURSE_GUIDE_PAGES } from "./course-guide-pages";
import { EXTRA_COURSE_GUIDE_PAGES } from "./extra-static-pages";
import { IGNOU_ADMISSION_DEFAULT_PAGE } from "./ignou-admission-default";
import { STUDENT_ZONE_PAGES, StudentZonePageData } from "./student-zone-pages";
import { sanitizeCustomSections } from "./custom-sections";
import { sanitizePublicHtml, sanitizeSafeUrl, stripDecorativeIcons } from "./sanitize";
import { slugify } from "./slug";
import { CmsContentBlock, CmsPage, CmsPageGroup, NavbarMenuGroup } from "./types";

const UG_COURSE_SLUGS = new Set(["ba", "bba", "bca", "bcom", "bsc", "bed", "blis", "bsw"]);

export function inferNavbarGroup(
  route: string,
  group: CmsPageGroup
): NavbarMenuGroup {
  const lower = route.toLowerCase();
  if (group === "student-zone" || lower.startsWith("/ignou-")) {
    return "student-zone";
  }

  if (lower.startsWith("/distance-")) {
    const tokenMatch = lower.match(/^\/distance-([a-z]+)-/);
    const codeToken = tokenMatch?.[1] || "";
    const isUg = UG_COURSE_SLUGS.has(codeToken);
    return isUg ? "distance-ug" : "distance-pg";
  }

  return "distance-ug";
}

/**
 * Converts a public route path (e.g. "/distance-ba-from-ignou")
 * into a safe Firestore document ID (e.g. "distance-ba-from-ignou").
 */
export function routeToCmsId(route: string): string {
  const clean = route
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, "");
  if (!clean) return "home";
  return clean
    .split("/")
    .map((part) => slugify(part) || part.replace(/[^a-z0-9-_]/g, "-"))
    .join("__");
}

/**
 * Normalizes a user-entered route or slug into a clean leading-slash path.
 */
export function normalizeCmsRoute(rawRoute: string, _group?: CmsPageGroup): string {
  void _group;
  const trimmed = rawRoute.trim().toLowerCase();
  const stripped = trimmed.replace(/^\/+|\/+$/g, "");
  if (!stripped) return "/";

  const singleSegment = stripped.includes("/")
    ? stripped
        .split("/")
        .map((seg) => slugify(seg) || seg)
        .filter(Boolean)
        .join("/")
    : slugify(stripped) || stripped;

  return `/${singleSegment}`;
}

function mapStaticToCmsPage(
  route: string,
  data: StudentZonePageData,
  group: CmsPageGroup
): CmsPage {
  return {
    id: routeToCmsId(route),
    key: data.key,
    route,
    group,
    navLabel: data.navLabel,
    defaultCourse: data.defaultCourse,
    metaTitle: data.metaTitle,
    metaDescription: data.metaDescription,
    title: data.title,
    heroIntro: [...(data.heroIntro || [])],
    heroImage: data.heroImage || "",
    heroImageAlt: data.heroImageAlt || "",
    sections: (data.sections || []).map((sec) => ({
      heading: sec.heading,
      blocks: sec.blocks.map((block) => ({ ...block })),
    })),
    customSections: data.customSections ? [...data.customSections] : [],
    faqs: (data.faqs || []).map((faq) => ({ ...faq })),
    status: data.status || "published",
    showInNavbar: true,
    navbarGroup: inferNavbarGroup(route, group),
    isCustomPage: false,
    isCustomized: false,
  };
}

export function isRemovedOnlineOrMbaRoute(routeOrId?: string | null): boolean {
  const lower = (routeOrId || "").trim().toLowerCase();
  if (!lower) return false;
  return (
    lower.startsWith("/online-") ||
    lower.startsWith("online-") ||
    lower === "/mba" ||
    lower.startsWith("/mba/") ||
    lower.startsWith("/mba-") ||
    lower.startsWith("mba__") ||
    lower.startsWith("mba-")
  );
}

export function getAllStaticPageTemplates(): CmsPage[] {
  const allCourseGuides = {
    ...COURSE_GUIDE_PAGES,
    ...EXTRA_COURSE_GUIDE_PAGES,
  };
  const courseGuides = Object.entries(allCourseGuides)
    .filter(([route]) => !isRemovedOnlineOrMbaRoute(route))
    .map(([route, data]) => mapStaticToCmsPage(route, data, "course-guide"));
  const studentZone = [
    mapStaticToCmsPage("/ignou-admission", IGNOU_ADMISSION_DEFAULT_PAGE, "student-zone"),
    ...Object.entries(STUDENT_ZONE_PAGES).map(([route, data]) =>
      mapStaticToCmsPage(route, data, "student-zone")
    ),
  ];

  return [...courseGuides, ...studentZone];
}

export function getStaticPageTemplateByRoute(route: string): CmsPage | null {
  const normalized = route.startsWith("/") ? route.toLowerCase() : `/${route.toLowerCase()}`;
  if (isRemovedOnlineOrMbaRoute(normalized)) {
    return null;
  }
  if (normalized === "/ignou-admission") {
    return mapStaticToCmsPage(
      "/ignou-admission",
      IGNOU_ADMISSION_DEFAULT_PAGE,
      "student-zone"
    );
  }
  if (COURSE_GUIDE_PAGES[normalized]) {
    return mapStaticToCmsPage(normalized, COURSE_GUIDE_PAGES[normalized], "course-guide");
  }
  if (EXTRA_COURSE_GUIDE_PAGES[normalized]) {
    return mapStaticToCmsPage(
      normalized,
      EXTRA_COURSE_GUIDE_PAGES[normalized],
      "course-guide"
    );
  }
  if (STUDENT_ZONE_PAGES[normalized]) {
    return mapStaticToCmsPage(normalized, STUDENT_ZONE_PAGES[normalized], "student-zone");
  }
  return null;
}

export function getStaticPageTemplateById(id: string): CmsPage | null {
  const cleanId = id.trim().toLowerCase();
  return (
    getAllStaticPageTemplates().find(
      (page) => page.id.toLowerCase() === cleanId || page.key.toLowerCase() === cleanId
    ) || null
  );
}

function sanitizeContentBlock(block: CmsContentBlock): CmsContentBlock {
  if (block.type === "subheading") {
    return { type: "subheading", text: stripDecorativeIcons(block.text || "") };
  }
  if (block.type === "paragraph") {
    return { type: "paragraph", rich: stripDecorativeIcons(block.rich || "") };
  }
  if (block.type === "ul" || block.type === "ol") {
    return {
      type: block.type,
      items: Array.isArray(block.items)
        ? block.items.map((item) => stripDecorativeIcons(item || ""))
        : [],
    };
  }
  if (block.type === "table") {
    return {
      type: "table",
      hasHeader: block.hasHeader !== false,
      rows: Array.isArray(block.rows)
        ? block.rows.map((row) =>
            Array.isArray(row) ? row.map((cell) => stripDecorativeIcons(String(cell ?? ""))) : []
          )
        : [],
    };
  }
  if (block.type === "image") {
    return {
      type: "image",
      src: sanitizeSafeUrl(block.src) || "",
      alt: stripDecorativeIcons(block.alt || ""),
      caption: stripDecorativeIcons(block.caption || ""),
    };
  }
  if (block.type === "html") {
    return {
      type: "html",
      html: sanitizePublicHtml(block.html || ""),
    };
  }
  return block;
}

export function sanitizeCmsPage(page: CmsPage): CmsPage {
  const group: CmsPageGroup = page.group || "custom";
  const route = normalizeCmsRoute(page.route || `/${page.id}`, group);
  return {
    ...page,
    id: page.id || routeToCmsId(route),
    route,
    group,
    title: stripDecorativeIcons(page.title || ""),
    navLabel: stripDecorativeIcons(page.navLabel || page.title || ""),
    metaTitle: stripDecorativeIcons(page.metaTitle || page.title || ""),
    metaDescription: stripDecorativeIcons(page.metaDescription || ""),
    ...(page.canonicalUrl
      ? { canonicalUrl: sanitizeSafeUrl(page.canonicalUrl) || "" }
      : {}),
    heroIntro: Array.isArray(page.heroIntro)
      ? page.heroIntro.map((p) => stripDecorativeIcons(p || "")).filter(Boolean)
      : [],
    heroImage: page.heroImage ? sanitizeSafeUrl(page.heroImage) || "" : "",
    heroImageAlt: stripDecorativeIcons(page.heroImageAlt || ""),
    sections: Array.isArray(page.sections)
      ? page.sections.map((sec) => ({
          heading: stripDecorativeIcons(sec.heading || ""),
          blocks: Array.isArray(sec.blocks) ? sec.blocks.map(sanitizeContentBlock) : [],
        }))
      : [],
    customSections: sanitizeCustomSections(page.customSections) || [],
    faqs: Array.isArray(page.faqs)
      ? page.faqs
          .map((faq) => ({
            question: stripDecorativeIcons(faq.question || ""),
            answer: stripDecorativeIcons(faq.answer || ""),
          }))
          .filter((faq) => faq.question.trim().length > 0)
      : [],
    status: page.status === "draft" ? "draft" : "published",
    ...(page.isDeleted ? { isDeleted: true } : { isDeleted: false }),
  };
}
