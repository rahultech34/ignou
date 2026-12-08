import { NextRequest, NextResponse } from "next/server";
import { readMediaFile } from "@/lib/media-storage";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filename } = await params;
  const file = await readMediaFile(filename);

  if (!file) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const totalSize = file.buffer.length;
  const rangeHeader = request.headers.get("range");

  if (rangeHeader && rangeHeader.startsWith("bytes=")) {
    const [startStr, endStr] = rangeHeader.replace("bytes=", "").split("-");
    const start = startStr ? Number.parseInt(startStr, 10) : 0;
    const end = endStr ? Number.parseInt(endStr, 10) : totalSize - 1;

    if (
      Number.isFinite(start) &&
      Number.isFinite(end) &&
      start >= 0 &&
      start < totalSize &&
      end >= start
    ) {
      const clampedEnd = Math.min(end, totalSize - 1);
      const chunk = file.buffer.subarray(start, clampedEnd + 1);
      return new NextResponse(new Uint8Array(chunk), {
        status: 206,
        headers: {
          "Content-Type": file.mimeType,
          "Content-Length": String(chunk.length),
          "Content-Range": `bytes ${start}-${clampedEnd}/${totalSize}`,
          "Accept-Ranges": "bytes",
          "Cache-Control": "public, max-age=31536000, immutable",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
  }

  return new NextResponse(new Uint8Array(file.buffer), {
    status: 200,
    headers: {
      "Content-Type": file.mimeType,
      "Content-Length": String(totalSize),
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
