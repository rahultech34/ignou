import { NextRequest, NextResponse } from "next/server";
import mammoth from "mammoth";
import { extractText } from "unpdf";
import { getAdminFromRequest } from "@/lib/auth";
import { sanitizePublicHtml } from "@/lib/sanitize";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function pdfTextToHtml(rawText: string): string {
  const blocks = rawText
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean);

  if (blocks.length === 0) return "";

  return blocks
    .map((block) => {
      const lines = block
        .split("\n")
        .map((line) => escapeHtml(line.trim()))
        .filter(Boolean);
      return `<p>${lines.join("<br />")}</p>`;
    })
    .join("\n");
}

export async function POST(request: NextRequest) {
  const admin = await getAdminFromRequest(request);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Please upload a PDF or DOCX file." },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { error: "File exceeds the 10MB limit." },
        { status: 400 }
      );
    }

    const fileName = file.name.toLowerCase();
    const isPdf = file.type === "application/pdf" || fileName.endsWith(".pdf");
    const isDocx =
      file.type ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      fileName.endsWith(".docx");

    if (!isPdf && !isDocx) {
      return NextResponse.json(
        { error: "Unsupported file format. Only PDF and DOCX files are allowed." },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();

    if (isDocx) {
      const result = await mammoth.convertToHtml({
        buffer: Buffer.from(arrayBuffer),
      });
      const cleanedHtml = sanitizePublicHtml(result.value || "");
      return NextResponse.json({ success: true, text: cleanedHtml });
    }

    const pdfResult = await extractText(new Uint8Array(arrayBuffer), {
      mergePages: true,
    });
    const rawPdfText = Array.isArray(pdfResult.text)
      ? pdfResult.text.join("\n\n")
      : pdfResult.text || "";
    const html = sanitizePublicHtml(pdfTextToHtml(rawPdfText));
    return NextResponse.json({ success: true, text: html });
  } catch (err: unknown) {
    console.error("[api/extract-document] Error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to extract document.",
      },
      { status: 500 }
    );
  }
}
