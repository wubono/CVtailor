export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { fetchJobFromUrl } from "@/lib/job/fetchJob";

function extractJobMetaFromText(text: string): {
  jobTitle: string | null;
  companyName: string | null;
} {
  const lines = text.split(/\n/).map((l) => l.trim()).filter(Boolean);

  // First short line is likely the job title
  const titleLine = lines.find((l) => l.length >= 3 && l.length <= 80);
  const jobTitle = titleLine ?? null;

  // Look for "at [Company]", "About [Company]", or "Company: [Name]" in first 600 chars
  const snippet = text.slice(0, 600);
  const patterns = [
    /\bat\s+([A-Z][A-Za-z0-9\s&.,'()-]{1,40}?)(?:\s*[,\n]|\s+is\b|\s+we\b|\s+–)/,
    /About\s+([A-Z][A-Za-z0-9\s&.,'()-]{1,40}?)(?:\s*[\n:])/,
    /Company[:\s]+([A-Z][A-Za-z0-9\s&.,'()-]{1,40}?)(?:\s*\n)/i,
  ];
  let companyName: string | null = null;
  for (const p of patterns) {
    const m = snippet.match(p);
    if (m) {
      companyName = m[1].trim();
      break;
    }
  }

  return { jobTitle, companyName };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { url, rawText } = body;

    if (rawText) {
      const { jobTitle, companyName } = extractJobMetaFromText(rawText);
      return NextResponse.json({
        jobTitle,
        companyName,
        description: rawText,
        source: "text",
        blocked: false,
      });
    }

    if (!url) {
      return NextResponse.json({ error: "URL or rawText required" }, { status: 400 });
    }

    const result = await fetchJobFromUrl(url);
    return NextResponse.json(result);
  } catch (err) {
    console.error("[fetch-job]", err);
    return NextResponse.json(
      { jobTitle: null, companyName: null, description: "", source: "url", blocked: true },
      { status: 200 }
    );
  }
}
