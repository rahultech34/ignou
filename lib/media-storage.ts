import fs from "fs/promises";
import path from "path";
import { getDb } from "./firebase-admin";

const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");
const MEDIA_BLOBS_COLLECTION = "mediaBlobs";
// Keep chunks well under Firestore's 1 MiB document size limit
const CHUNK_SIZE_BYTES = 600 * 1024;
const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;

const EXT_TO_MIME: Record<string, string> = {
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

interface MediaBlobDoc {
  filename: string;
  mimeType: string;
  size: number;
  chunkCount: number;
  data?: Buffer | Uint8Array;
  updatedAt?: string;
}

export function sanitizeUploadFilename(raw: string): string | null {
  const base = path.basename(raw);
  if (!base || base === ".gitkeep" || !SAFE_FILENAME_REGEX.test(base)) {
    return null;
  }
  return base;
}

export function inferMimeType(filename: string, fallback = "application/octet-stream"): string {
  const ext = path.extname(filename).toLowerCase();
  return EXT_TO_MIME[ext] || fallback;
}

function toBuffer(value: unknown): Buffer | null {
  if (!value) return null;
  if (Buffer.isBuffer(value)) return value;
  if (value instanceof Uint8Array) return Buffer.from(value);
  return null;
}

/**
 * Persists an uploaded file both to local disk (best-effort cache) and to
 * Cloud Firestore so uploads survive redeploys and work across dev/live.
 */
export async function saveMediaFile(
  filename: string,
  mimeType: string,
  buffer: Buffer
): Promise<void> {
  const safeName = sanitizeUploadFilename(filename);
  if (!safeName) {
    throw new Error("Invalid upload filename");
  }

  let diskSaved = false;
  try {
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOADS_DIR, safeName), buffer);
    diskSaved = true;
  } catch (err) {
    console.warn("[media-storage] Could not write file to local disk:", err);
  }

  const db = getDb();
  if (!db) {
    if (!diskSaved) {
      throw new Error("Neither local disk nor Cloud Firestore is available for file storage.");
    }
    return;
  }

  const docRef = db.collection(MEDIA_BLOBS_COLLECTION).doc(safeName);
  const updatedAt = new Date().toISOString();

  if (buffer.length <= CHUNK_SIZE_BYTES) {
    await docRef.set({
      filename: safeName,
      mimeType,
      size: buffer.length,
      chunkCount: 1,
      data: buffer,
      updatedAt,
    });
    return;
  }

  const chunkCount = Math.ceil(buffer.length / CHUNK_SIZE_BYTES);
  await docRef.set({
    filename: safeName,
    mimeType,
    size: buffer.length,
    chunkCount,
    updatedAt,
  });

  const chunkWrites: Promise<unknown>[] = [];
  for (let i = 0; i < chunkCount; i++) {
    const start = i * CHUNK_SIZE_BYTES;
    const end = Math.min(start + CHUNK_SIZE_BYTES, buffer.length);
    const slice = buffer.subarray(start, end);
    chunkWrites.push(
      docRef.collection("chunks").doc(String(i)).set({
        index: i,
        data: slice,
      })
    );
  }
  await Promise.all(chunkWrites);
}

/**
 * Reads an uploaded file from local disk first, falling back to Cloud Firestore
 * (and warming local disk cache on hit).
 */
export async function readMediaFile(
  filename: string
): Promise<{ buffer: Buffer; mimeType: string } | null> {
  const safeName = sanitizeUploadFilename(filename);
  if (!safeName) return null;

  const diskPath = path.join(UPLOADS_DIR, safeName);
  try {
    const buffer = await fs.readFile(diskPath);
    return {
      buffer,
      mimeType: inferMimeType(safeName),
    };
  } catch {
    // Cache miss on disk; fall back to Firestore
  }

  const db = getDb();
  if (!db) return null;

  try {
    const docRef = db.collection(MEDIA_BLOBS_COLLECTION).doc(safeName);
    const snap = await docRef.get();
    if (!snap.exists) return null;

    const meta = snap.data() as MediaBlobDoc | undefined;
    if (!meta) return null;

    const mimeType = meta.mimeType || inferMimeType(safeName);
    let buffer: Buffer | null = null;

    const inlineBuf = toBuffer(meta.data);
    if (inlineBuf) {
      buffer = inlineBuf;
    } else if (meta.chunkCount > 0) {
      const chunkDocs = await Promise.all(
        Array.from({ length: meta.chunkCount }, (_, i) =>
          docRef.collection("chunks").doc(String(i)).get()
        )
      );
      const parts: Buffer[] = [];
      for (const chunkSnap of chunkDocs) {
        if (!chunkSnap.exists) return null;
        const part = toBuffer(chunkSnap.data()?.data);
        if (!part) return null;
        parts.push(part);
      }
      buffer = Buffer.concat(parts);
    }

    if (!buffer) return null;

    // Best-effort local disk cache warm-up for subsequent requests
    try {
      await fs.mkdir(UPLOADS_DIR, { recursive: true });
      await fs.writeFile(diskPath, buffer);
    } catch {
      // Ignore read-only filesystem errors
    }

    return { buffer, mimeType };
  } catch (err) {
    console.error("[media-storage] Failed to read media blob from Firestore:", err);
    return null;
  }
}

/**
 * Deletes an uploaded file from both local disk and Cloud Firestore.
 */
export async function deleteMediaFile(filename: string): Promise<void> {
  const safeName = sanitizeUploadFilename(filename);
  if (!safeName) return;

  try {
    await fs.unlink(path.join(UPLOADS_DIR, safeName));
  } catch {
    // Ignore if already absent on disk
  }

  const db = getDb();
  if (!db) return;

  try {
    const docRef = db.collection(MEDIA_BLOBS_COLLECTION).doc(safeName);
    const chunksSnap = await docRef.collection("chunks").get();
    if (!chunksSnap.empty) {
      await Promise.all(chunksSnap.docs.map((d) => d.ref.delete()));
    }
    await docRef.delete();
  } catch (err) {
    console.error("[media-storage] Failed to delete media blob from Firestore:", err);
  }
}
