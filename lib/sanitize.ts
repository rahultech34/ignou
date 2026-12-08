import sanitizeHtml from "sanitize-html";

const DECORATIVE_ICON_REGEX =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2705}\u{2728}\u{274C}\u{2714}\u{1F000}-\u{1F9FF}\u{2300}-\u{23FF}\u{2139}\u{FE0F}\u{270D}\u{2696}\u{2699}\u{269B}\u{26A0}\u{26A1}\u{2601}\u{2713}\u{25AA}\u{2197}\u{2B55}]/gu;

const SAFE_ALLOWED_TAGS = [
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "br",
  "hr",
  "div",
  "span",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "del",
  "mark",
  "small",
  "sub",
  "sup",
  "code",
  "pre",
  "blockquote",
  "ul",
  "ol",
  "li",
  "a",
  "img",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "th",
  "td",
  "caption",
  "figure",
  "figcaption",
  "details",
  "summary",
  "video",
  "source",
  "iframe",
  "form",
  "fieldset",
  "legend",
  "label",
  "input",
  "textarea",
  "select",
  "option",
  "button",
];

const TRUSTED_IFRAME_PREFIXES = [
  "https://www.youtube.com/embed/",
  "https://www.youtube-nocookie.com/embed/",
  "https://player.vimeo.com/video/",
  "https://docs.google.com/forms/",
];

export function isTrustedEmbedUrl(rawUrl?: string | null): boolean {
  const safe = sanitizeSafeUrl(rawUrl);
  if (!safe) return false;
  return TRUSTED_IFRAME_PREFIXES.some((prefix) => safe.startsWith(prefix));
}

const BLOCKED_LINK_DOMAIN_REGEX =
  /^https?:\/\/[^"']*(?:distanceeducationschool\.com|ignou\.ac\.in)/i;

/**
 * Validates a user-supplied URL and returns the trimmed URL if safe, or null otherwise.
 * Rejects javascript:, data:, vbscript:, protocol-relative //, and other unsafe schemes.
 */
export function sanitizeSafeUrl(
  rawUrl?: string | null,
  options: { allowMailtoTel?: boolean; allowHash?: boolean } = {}
): string | null {
  if (!rawUrl) return null;
  // Remove ASCII control characters and whitespace before scheme checks
  const cleaned = rawUrl.replace(/[\u0000-\u001F\u007F]/g, "").trim();
  if (!cleaned) return null;

  if (options.allowHash && cleaned.startsWith("#")) {
    return cleaned;
  }

  // Allow relative paths starting with a single '/' (reject protocol-relative '//')
  if (cleaned.startsWith("/") && !cleaned.startsWith("//")) {
    return cleaned;
  }

  try {
    const parsed = new URL(cleaned);
    const allowedProtocols = options.allowMailtoTel
      ? new Set(["http:", "https:", "mailto:", "tel:"])
      : new Set(["http:", "https:"]);
    if (allowedProtocols.has(parsed.protocol)) {
      return cleaned;
    }
  } catch {
    return null;
  }

  return null;
}

export function stripDecorativeIcons(input: string): string {
  if (!input) return input;
  return input
    .replace(DECORATIVE_ICON_REGEX, "")
    .replace(/(<li[^>]*>)\s+/gi, "$1")
    .replace(/\s{2,}/g, " ");
}

function buildSanitizerOptions(allowClasses: boolean): sanitizeHtml.IOptions {
  return {
    allowedTags: SAFE_ALLOWED_TAGS,
    allowedAttributes: {
      ...(allowClasses ? { "*": ["class", "style"] } : {}),
      a: ["href", "title", "target", "rel", ...(allowClasses ? ["style"] : [])],
      img: ["src", "alt", "title", "width", "height", "loading", ...(allowClasses ? ["style"] : [])],
      video: [
        "src",
        "controls",
        "preload",
        "poster",
        "width",
        "height",
        "playsinline",
        "muted",
        "loop",
        "title",
        "aria-label",
        ...(allowClasses ? ["class", "style"] : []),
      ],
      source: ["src", "type"],
      iframe: [
        "src",
        "title",
        "width",
        "height",
        "allow",
        "allowfullscreen",
        "frameborder",
        "loading",
        "referrerpolicy",
        ...(allowClasses ? ["class", "style"] : []),
      ],
      form: ["action", "method", ...(allowClasses ? ["class", "style"] : [])],
      label: ["for", ...(allowClasses ? ["class", "style"] : [])],
      input: [
        "type",
        "name",
        "id",
        "value",
        "placeholder",
        "required",
        "disabled",
        "readonly",
        "checked",
        "min",
        "max",
        "minlength",
        "maxlength",
        "pattern",
        "autocomplete",
        ...(allowClasses ? ["class", "style"] : []),
      ],
      textarea: [
        "name",
        "id",
        "rows",
        "cols",
        "placeholder",
        "required",
        "disabled",
        "readonly",
        "maxlength",
        ...(allowClasses ? ["class", "style"] : []),
      ],
      select: [
        "name",
        "id",
        "required",
        "disabled",
        ...(allowClasses ? ["class", "style"] : []),
      ],
      option: ["value", "selected", "disabled"],
      button: ["type", "name", "value", "disabled", ...(allowClasses ? ["class", "style"] : [])],
      td: ["colspan", "rowspan", ...(allowClasses ? ["style"] : [])],
      th: ["colspan", "rowspan", "scope", ...(allowClasses ? ["style"] : [])],
    },
    ...(allowClasses
      ? {
        allowedStyles: {
          "*": {
            color: [/^#[0-9a-fA-F]{3,8}$/, /^rgb\(/, /^rgba\(/],
            "background-color": [/^#[0-9a-fA-F]{3,8}$/, /^rgb\(/, /^rgba\(/],
            "text-align": [/^left$/, /^right$/, /^center$/, /^justify$/],
            "margin": [/^[0-9.\spxem%-]+$/],
            "margin-top": [/^[0-9.]+(px|em|rem|%)$/],
            "margin-bottom": [/^[0-9.]+(px|em|rem|%)$/],
            "padding": [/^[0-9.\spxem%-]+$/],
            "line-height": [/^[0-9.]+(px|em|rem|%)?$/],
            "letter-spacing": [/^[0-9.-]+(px|em|rem)?$/],
            "font-weight": [/^(normal|bold|bolder|lighter|[1-9]00)$/],
            "font-size": [/^[0-9.]+(px|em|rem|%)$/],
            "border": [/^[0-9a-zA-Z\s#.,()-]+$/],
            "border-collapse": [/^collapse$/, /^separate$/],
            "border-radius": [/^[0-9.\spxem%-]+$/],
            "width": [/^[0-9.]+(px|em|rem|%)$/],
            "max-width": [/^[0-9.]+(px|em|rem|%)$/],
            "height": [/^(auto|[0-9.]+(px|em|rem|%))$/],
            "aspect-ratio": [/^[0-9.\s/]+$/],
          },
        },
      }
      : {}),
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: {
      img: ["http", "https"],
      video: ["http", "https"],
      source: ["http", "https"],
      iframe: ["https"],
    },
    allowProtocolRelative: false,
    disallowedTagsMode: "discard",
    transformTags: {
      a: (tagName, attribs) => {
        const href = attribs.href || "";
        if (BLOCKED_LINK_DOMAIN_REGEX.test(href)) {
          return { tagName: "strong", attribs: {} };
        }
        const safeHref = sanitizeSafeUrl(href, { allowMailtoTel: true, allowHash: true });
        if (!safeHref) {
          const rest = { ...attribs };
          delete rest.href;
          return { tagName, attribs: rest };
        }
        const nextAttribs: Record<string, string> = {
          ...attribs,
          href: safeHref,
        };
        if (nextAttribs.target === "_blank") {
          nextAttribs.rel = "noopener noreferrer";
        }
        return { tagName, attribs: nextAttribs };
      },
      img: (tagName, attribs) => {
        const safeSrc = sanitizeSafeUrl(attribs.src);
        if (!safeSrc) {
          return { tagName: "span", attribs: {} };
        }
        return {
          tagName,
          attribs: {
            ...attribs,
            src: safeSrc,
          },
        };
      },
      video: (tagName, attribs) => {
        const nextAttribs: Record<string, string> = { ...attribs };
        if (attribs.src) {
          const safeSrc = sanitizeSafeUrl(attribs.src);
          if (!safeSrc) {
            delete nextAttribs.src;
          } else {
            nextAttribs.src = safeSrc;
          }
        }
        if (attribs.poster) {
          const safePoster = sanitizeSafeUrl(attribs.poster);
          if (!safePoster) {
            delete nextAttribs.poster;
          } else {
            nextAttribs.poster = safePoster;
          }
        }
        return { tagName, attribs: nextAttribs };
      },
      source: (tagName, attribs) => {
        const safeSrc = sanitizeSafeUrl(attribs.src);
        if (!safeSrc) {
          return { tagName: "span", attribs: {} };
        }
        return {
          tagName,
          attribs: {
            ...attribs,
            src: safeSrc,
          },
        };
      },
      iframe: (tagName, attribs) => {
        if (!isTrustedEmbedUrl(attribs.src)) {
          return { tagName: "span", attribs: {} };
        }
        return {
          tagName,
          attribs: {
            ...attribs,
            src: attribs.src.trim(),
          },
        };
      },
      form: (tagName, attribs) => {
        const nextAttribs: Record<string, string> = { ...attribs };
        if (attribs.action) {
          const safeAction = sanitizeSafeUrl(attribs.action, { allowHash: true });
          if (!safeAction) {
            delete nextAttribs.action;
          } else {
            nextAttribs.action = safeAction;
          }
        }
        return { tagName, attribs: nextAttribs };
      },
    },
  };
}

export function sanitizePublicHtml(html: string): string {
  if (!html) return html;
  const sanitized = sanitizeHtml(html, buildSanitizerOptions(true));
  return sanitized
    .replace(DECORATIVE_ICON_REGEX, "")
    .replace(/<span[^>]*>\s*<\/span>/gi, "")
    .replace(/(<li[^>]*>)\s+/gi, "$1");
}

export function sanitizePastedHtml(html: string): string {
  if (!html) return "";
  const sanitized = sanitizeHtml(html, buildSanitizerOptions(false));
  return sanitized.replace(/&nbsp;/g, " ");
}

export function sanitizeSchemaMarkup(raw?: string | null): string | undefined {
  if (!raw || !raw.trim()) return undefined;
  let candidate = raw.trim();
  const scriptMatch = candidate.match(
    /^<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>$/i
  );
  if (scriptMatch) {
    candidate = scriptMatch[1].trim();
  }
  try {
    const parsed = JSON.parse(candidate);
    if (parsed && typeof parsed === "object") {
      return JSON.stringify(parsed, null, 2);
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export function sanitizeGuideLinkUrl(url?: string): string {
  if (!url || url.includes("distanceeducationschool.com") || url.includes("ignou.ac.in")) {
    return "/ignou-admission";
  }
  return sanitizeSafeUrl(url, { allowHash: true }) || "/ignou-admission";
}

export function sanitizeResourceLinkUrl(url?: string, slug?: string): string {
  if (!url) return "/ignou-admission";
  if (url.startsWith("/student-zone/")) {
    return url.slice("/student-zone".length);
  }
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  if (slug) {
    if (slug.includes("hall-ticket")) return "/ignou-hall-ticket";
    if (slug.includes("assignment")) return "/ignou-assignment";
    if (slug.includes("grade-card")) return "/ignou-gradecard";
    if (slug.includes("re-registration")) return "/ignou-re-registration";
    if (slug.includes("egyankosh") || slug.includes("study")) return "/ignou-study-material";
  }
  if (
    url.includes("ignou.ac.in") ||
    url.includes("ignou.samarth.edu.in") ||
    url.includes("egyankosh.ac.in") ||
    url.includes("distanceeducationschool.com")
  ) {
    return "/ignou-admission";
  }
  return sanitizeSafeUrl(url) || "/ignou-admission";
}
