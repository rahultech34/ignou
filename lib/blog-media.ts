export const PRESET_BLOG_TAGS = [
  "IGNOU",
  "Admissions",
  "Online MBA",
  "Distance MBA",
  "MBA",
  "MCA",
  "Exam Updates",
  "Datesheet",
  "Assignments",
  "Results",
  "Hall Ticket",
  "Study Material",
  "Business",
  "Education",
  "Educational",
  "Leadership",
  "Business Analytics",
  "Business Management",
  "UGC",
  "NIRF",
  "Open Universities",
  "Webinar",
  "News",
] as const;

export const ALLOWED_VIDEO_MIME_TYPES = [
  "video/mp4",
  "video/webm",
  "video/ogg",
  "video/quicktime",
  "video/x-m4v",
] as const;

export const ALLOWED_VIDEO_ACCEPT =
  "video/mp4,video/webm,video/ogg,video/quicktime,.mp4,.webm,.ogg,.ogv,.mov,.m4v";

// Keep comfortably below Vercel's 4.5MB serverless body limit
export const MAX_VIDEO_SIZE_BYTES = 4 * 1024 * 1024; // 4MB

export function validateVideoFile(file: File): string | null {
  const lower = file.name.toLowerCase();
  const hasValidExt = /\.(mp4|webm|ogg|ogv|mov|m4v)$/.test(lower);
  const hasValidMime = ALLOWED_VIDEO_MIME_TYPES.includes(
    file.type as (typeof ALLOWED_VIDEO_MIME_TYPES)[number]
  );

  if (!hasValidMime && !(hasValidExt && (!file.type || file.type === "application/octet-stream"))) {
    return "Invalid video format. Supported formats: MP4, WebM, OGG, MOV.";
  }
  if (file.size > MAX_VIDEO_SIZE_BYTES) {
    return "Video exceeds 4MB limit. Please upload a video smaller than 4MB.";
  }
  return null;
}

export function extractYouTubeId(rawUrl: string): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
    }

    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      if (parsed.pathname === "/watch") {
        const v = parsed.searchParams.get("v");
        return v && /^[a-zA-Z0-9_-]{6,20}$/.test(v) ? v : null;
      }
      const parts = parsed.pathname.split("/").filter(Boolean);
      if (parts.length >= 2 && ["embed", "shorts", "live", "v"].includes(parts[0])) {
        return /^[a-zA-Z0-9_-]{6,20}$/.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function toYouTubeEmbedUrl(rawUrl: string): string | null {
  const id = extractYouTubeId(rawUrl);
  if (!id) return null;
  return `https://www.youtube.com/embed/${id}`;
}

export function normalizeGoogleFormEmbedUrl(rawUrl: string): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    if (parsed.hostname !== "docs.google.com" || !parsed.pathname.startsWith("/forms")) {
      return null;
    }
    if (!parsed.searchParams.has("embedded")) {
      parsed.searchParams.set("embedded", "true");
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function inferVideoMimeType(url: string, explicit?: string): string {
  if (explicit && explicit.startsWith("video/")) {
    return explicit === "video/quicktime" ? "video/mp4" : explicit;
  }
  const clean = url.split("?")[0].toLowerCase();
  if (clean.endsWith(".webm")) return "video/webm";
  if (clean.endsWith(".ogg") || clean.endsWith(".ogv")) return "video/ogg";
  return "video/mp4";
}
