import { NextRequest, NextResponse } from "next/server";
import { getAdminFromRequest } from "@/lib/auth";
import { addMediaItem } from "@/lib/admin-data";
import { saveMediaFile } from "@/lib/media-storage";
import path from "path";
import crypto from "crypto";

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
  "image/avif": ".avif",
  "application/pdf": ".pdf",
  "video/mp4": ".mp4",
  "video/x-m4v": ".mp4",
  "video/webm": ".webm",
  "video/ogg": ".ogg",
  "video/quicktime": ".mov",
};

const ALLOWED_EXT_TO_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".pdf": "application/pdf",
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".webm": "video/webm",
  ".ogg": "video/ogg",
  ".ogv": "video/ogg",
  ".mov": "video/quicktime",
};

export async function POST(request: NextRequest) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const rawExt = path.extname(file.name).toLowerCase();
    let effectiveMime = file.type;
    if (!effectiveMime || effectiveMime === "application/octet-stream") {
      effectiveMime = ALLOWED_EXT_TO_MIME[rawExt] || "";
    }

    const safeExt = ALLOWED_MIME_TO_EXT[effectiveMime];
    if (!safeExt) {
      return NextResponse.json(
        {
          error:
            "Invalid file type. Supported types: JPG, PNG, WebP, GIF, AVIF, PDF, MP4, WebM, OGG, MOV.",
        },
        { status: 400 }
      );
    }

    const isVideo = effectiveMime.startsWith("video/");
    const MAX_SIZE = isVideo ? 4 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        {
          error: isVideo
            ? "Video exceeds 4MB limit. Please upload a video smaller than 4MB."
            : "File exceeds 10MB limit. Please upload a smaller file.",
        },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const ext =
      effectiveMime === "image/jpeg" && (rawExt === ".jpg" || rawExt === ".jpeg")
        ? rawExt
        : safeExt;
    const baseName = path
      .basename(file.name, path.extname(file.name))
      .replace(/[^a-zA-Z0-9-_]/g, "_")
      .toLowerCase();
    const randomHash = crypto.randomBytes(4).toString("hex");
    const uniqueFileName = `${baseName || "upload"}_${randomHash}${ext}`;

    await saveMediaFile(uniqueFileName, effectiveMime, buffer);

    const publicUrl = `/api/uploads/${uniqueFileName}`;

    const mediaItem = await addMediaItem({
      id: uniqueFileName,
      name: file.name,
      url: publicUrl,
      size: file.size,
      mimeType: effectiveMime,
      uploadedAt: new Date().toISOString(),
    });

    return NextResponse.json({ success: true, url: publicUrl, media: mediaItem });
  } catch (error: unknown) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to upload file" },
      { status: 500 }
    );
  }
}
