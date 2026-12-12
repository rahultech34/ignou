import { CustomPageSection, CustomSectionLayout } from "./types";
import { sanitizePublicHtml, sanitizeSafeUrl, stripDecorativeIcons } from "./sanitize";
import { slugify } from "./slug";

const VALID_LAYOUTS = new Set<CustomSectionLayout>([
  "rich",
  "image-top",
  "image-left",
  "image-right",
  "table",
]);

/**
 * Creates a fresh CustomPageSection with sensible defaults for the admin SectionBuilder.
 */
export function createEmptyCustomSection(
  order: number,
  layout: CustomSectionLayout = "rich"
): CustomPageSection {
  return {
    id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    heading: "",
    layout,
    contentHtml: "",
    imageUrl: "",
    imageAlt: "",
    tableRows:
      layout === "table"
        ? [
            ["Particular", "Details"],
            ["", ""],
          ]
        : undefined,
    hasTableHeader: layout === "table",
    visible: true,
    order,
  };
}

/**
 * Generates a stable DOM anchor ID for sticky sub-navigation and scroll targets.
 */
export function getCustomSectionAnchorId(
  section: CustomPageSection,
  index: number
): string {
  const base = slugify(section.heading || "") || slugify(section.id || "");
  return `section-${base || index + 1}-${index + 1}`;
}

/**
 * Sanitizes custom sections for safe persistence and public HTML/image rendering.
 */
export function sanitizeCustomSections(
  sections?: CustomPageSection[]
): CustomPageSection[] | undefined {
  if (!Array.isArray(sections)) return undefined;

  return sections.map((sec, idx) => {
    const layout: CustomSectionLayout = VALID_LAYOUTS.has(sec.layout)
      ? sec.layout
      : "rich";
    const safeImageUrl = sec.imageUrl ? sanitizeSafeUrl(sec.imageUrl) || "" : "";
    const sanitizedRows = Array.isArray(sec.tableRows)
      ? sec.tableRows.map((row) =>
          Array.isArray(row)
            ? row.map((cell) => stripDecorativeIcons(String(cell ?? "")))
            : []
        )
      : undefined;

    return {
      id: sec.id || `sec-${idx + 1}`,
      heading: stripDecorativeIcons(sec.heading || ""),
      layout,
      contentHtml: sec.contentHtml ? sanitizePublicHtml(sec.contentHtml) : "",
      imageUrl: safeImageUrl,
      imageAlt: stripDecorativeIcons(sec.imageAlt || ""),
      ...(sanitizedRows ? { tableRows: sanitizedRows } : {}),
      ...(typeof sec.hasTableHeader === "boolean"
        ? { hasTableHeader: sec.hasTableHeader }
        : {}),
      visible: sec.visible !== false,
      order: typeof sec.order === "number" && Number.isFinite(sec.order) ? sec.order : idx,
    };
  });
}

/**
 * Returns only visible custom sections sorted by their configured order.
 */
export function getVisibleCustomSections(
  sections?: CustomPageSection[]
): CustomPageSection[] {
  if (!Array.isArray(sections) || sections.length === 0) return [];
  return [...sections]
    .filter((sec) => sec.visible !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}
