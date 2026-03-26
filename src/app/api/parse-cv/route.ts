export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { parsePDF } from "@/lib/parsers/parsePDF";
import { parseDOCX } from "@/lib/parsers/parseDOCX";
import { extractCVStructure } from "@/lib/parsers/extractStructure";

const MAX_SIZE = 10 * 1024 * 1024; // 10 MB

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { fileBase64, mimetype, filename } = body;

    if (!fileBase64 || !mimetype) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const buffer = Buffer.from(fileBase64, "base64");

    if (buffer.byteLength > MAX_SIZE) {
      return NextResponse.json({ error: "File too large (max 10 MB)" }, { status: 413 });
    }

    let rawText: string;

    if (mimetype === "application/pdf") {
      rawText = await parsePDF(buffer);
    } else if (
      mimetype ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      rawText = await parseDOCX(buffer);
    } else {
      return NextResponse.json({ error: "Unsupported file type" }, { status: 400 });
    }

    if (!rawText || rawText.trim().length < 50) {
      return NextResponse.json(
        { error: "Could not extract text from the file. Please ensure it is not scanned/image-based." },
        { status: 422 }
      );
    }

    const structured = await extractCVStructure(rawText);

    return NextResponse.json({ rawText, structured });
  } catch (err) {
    console.error("[parse-cv]", err);
    return NextResponse.json(
      { error: "Failed to parse CV. Please try again." },
      { status: 500 }
    );
  }
}
