export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getAnthropic } from "@/lib/anthropic/client";
import {
  TAILOR_CV_SYSTEM_PROMPT,
  buildTailoringUserPrompt,
} from "@/lib/openai/prompts";
import { ParsedCVSchema } from "@/types";
import { renderToBuffer } from "@react-pdf/renderer";
import { ClassicTemplate } from "@/lib/pdf/templates/ClassicTemplate";
import { ModernTemplate } from "@/lib/pdf/templates/ModernTemplate";
import { MinimalTemplate } from "@/lib/pdf/templates/MinimalTemplate";
import { HelloTemplate, HELLO_DEFAULT_COLOR } from "@/lib/pdf/templates/HelloTemplate";
import { CreativeTemplate, CREATIVE_DEFAULT_COLOR } from "@/lib/pdf/templates/CreativeTemplate";
import { EditorialTemplate, EDITORIAL_DEFAULT_COLOR } from "@/lib/pdf/templates/EditorialTemplate";
import { StructuredTemplate, STRUCTURED_DEFAULT_COLOR } from "@/lib/pdf/templates/StructuredTemplate";
import { BoldTemplate, BOLD_DEFAULT_COLOR } from "@/lib/pdf/templates/BoldTemplate";
import { v4 as uuidv4 } from "uuid";
import React from "react";
import type { TemplateId } from "@/types";

const TEMPLATE_MAP: Record<string, React.ComponentType<{ data: import("@/types").ParsedCV; photoUrl?: string; accentColor?: string }>> = {
  hello: HelloTemplate,
  creative: CreativeTemplate,
  editorial: EditorialTemplate,
  structured: StructuredTemplate,
  bold: BoldTemplate,
  classic: ClassicTemplate,
  modern: ModernTemplate,
  minimal: MinimalTemplate,
};

const TEMPLATE_DEFAULT_COLORS: Partial<Record<TemplateId, string>> = {
  hello: HELLO_DEFAULT_COLOR,
  creative: CREATIVE_DEFAULT_COLOR,
  editorial: EDITORIAL_DEFAULT_COLOR,
  structured: STRUCTURED_DEFAULT_COLOR,
  bold: BOLD_DEFAULT_COLOR,
  classic: "#00A06C",
  modern: "#2563EB",
  minimal: "#374151",
};

async function checkRateLimit(supabase: ReturnType<typeof createClient>, userId: string) {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("generated_cvs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", oneHourAgo);

  return (count ?? 0) >= 10;
}

export async function POST(req: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rateLimited = await checkRateLimit(supabase, user.id);
    if (rateLimited) {
      return NextResponse.json(
        { error: "Rate limit reached. You can generate up to 10 CVs per hour." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { userCvId, jobDescription, jobTitle, companyName, jobUrl, templateId, accentColor, language } = body;

    if (!userCvId || !jobDescription || !templateId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // 1. Fetch the user's CV record
    const { data: cvRecord, error: cvError } = await supabase
      .from("user_cvs")
      .select("structured_data, photo_storage_path")
      .eq("id", userCvId)
      .eq("user_id", user.id)
      .single();

    if (cvError || !cvRecord) {
      return NextResponse.json({ error: "CV not found" }, { status: 404 });
    }

    const userCVData = cvRecord.structured_data;

    // 2. Get signed URL for photo if present
    let photoUrl: string | undefined;
    if (cvRecord.photo_storage_path) {
      const { data: photoData } = await supabase.storage
        .from("cv-photos")
        .createSignedUrl(cvRecord.photo_storage_path, 3600);
      if (photoData?.signedUrl) photoUrl = photoData.signedUrl;
    }

    // 3. Tailor CV with Claude Opus
    const anthropic = getAnthropic();
    const message = await anthropic.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 4000,
      system: TAILOR_CV_SYSTEM_PROMPT + "\n\nReturn ONLY valid JSON. No markdown fences, no explanation.",
      messages: [
        {
          role: "user",
          content: buildTailoringUserPrompt(userCVData, jobDescription, jobTitle, companyName, language),
        },
      ],
    });

    const textBlock = message.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") throw new Error("No response from Claude");

    // Strip accidental markdown code fences
    const raw = textBlock.text.replace(/^```(?:json)?\n?/i, "").replace(/\n?```$/i, "").trim();

    const parsed = JSON.parse(raw);
    const tailoredData = ParsedCVSchema.parse(parsed);

    // 4. Render PDF
    const TemplateComponent = TEMPLATE_MAP[templateId as string];
    if (!TemplateComponent) {
      return NextResponse.json({ error: "Invalid template" }, { status: 400 });
    }
    const resolvedColor = accentColor || TEMPLATE_DEFAULT_COLORS[templateId as TemplateId] || "#1B2A6B";
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pdfBuffer = await renderToBuffer(
      React.createElement(TemplateComponent, { data: tailoredData, photoUrl, accentColor: resolvedColor }) as any
    );

    // 5. Upload to Supabase storage
    const fileName = `${user.id}/${uuidv4()}.pdf`;
    const { error: uploadError } = await supabase.storage
      .from("generated-cvs")
      .upload(fileName, pdfBuffer, { contentType: "application/pdf" });

    if (uploadError) throw uploadError;

    // 6. Get signed URL (valid 24h)
    const { data: signedData } = await supabase.storage
      .from("generated-cvs")
      .createSignedUrl(fileName, 86400);

    // 7. Save to database
    const wordCount = JSON.stringify(tailoredData).split(/\s+/).length;

    const baseInsert = {
      user_id: user.id,
      job_title: jobTitle ?? null,
      company_name: companyName ?? null,
      job_url: jobUrl ?? null,
      job_description: jobDescription,
      template_id: templateId,
      tailored_data: tailoredData,
      photo_storage_path: cvRecord.photo_storage_path ?? null,
      pdf_storage_path: fileName,
      pdf_url: signedData?.signedUrl ?? null,
      word_count: wordCount,
      accent_color: resolvedColor,
    };

    // Try with language column; fall back without it if the column doesn't exist yet
    // (run the DB migration: ALTER TABLE generated_cvs ADD COLUMN IF NOT EXISTS language text DEFAULT 'en')
    let { data: generatedCV, error: dbError } = await supabase
      .from("generated_cvs")
      .insert({ ...baseInsert, language: language ?? "en" })
      .select()
      .single();

    if (dbError?.message?.includes("column") && dbError?.message?.includes("language")) {
      // Column not yet migrated — insert without language
      const fallback = await supabase
        .from("generated_cvs")
        .insert(baseInsert)
        .select()
        .single();
      generatedCV = fallback.data;
      dbError = fallback.error;
    }

    if (dbError) throw dbError;

    return NextResponse.json({
      generatedCV,
      pdfUrl: signedData?.signedUrl,
    });
  } catch (err) {
    console.error("[generate-cv]", err);
    return NextResponse.json(
      { error: "Failed to generate CV. Please try again." },
      { status: 500 }
    );
  }
}
