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
import { HelloTemplate } from "@/lib/pdf/templates/HelloTemplate";
import { CreativeTemplate } from "@/lib/pdf/templates/CreativeTemplate";
import { EditorialTemplate } from "@/lib/pdf/templates/EditorialTemplate";
import { StructuredTemplate } from "@/lib/pdf/templates/StructuredTemplate";
import { BoldTemplate } from "@/lib/pdf/templates/BoldTemplate";
import { v4 as uuidv4 } from "uuid";
import React from "react";
import type { ParsedCV, TemplateId } from "@/types";

const TEMPLATE_MAP: Record<string, React.ComponentType<{ data: ParsedCV; photoUrl?: string; accentColor?: string }>> = {
  hello: HelloTemplate,
  creative: CreativeTemplate,
  editorial: EditorialTemplate,
  structured: StructuredTemplate,
  bold: BoldTemplate,
  classic: ClassicTemplate,
  modern: ModernTemplate,
  minimal: MinimalTemplate,
};

export async function POST(req: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { groupCvIds, userCvId } = await req.json();
    if (!groupCvIds?.length || !userCvId) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    // Fetch the source generated CVs (one per template in the group)
    const { data: sourceCvs, error: srcErr } = await supabase
      .from("generated_cvs")
      .select("*")
      .in("id", groupCvIds)
      .eq("user_id", user.id);

    if (srcErr || !sourceCvs?.length) {
      return NextResponse.json({ error: "CVs not found" }, { status: 404 });
    }

    // Use the first CV for shared job metadata
    const ref = sourceCvs[0];

    // Fetch the user's updated CV
    const { data: userCv, error: cvErr } = await supabase
      .from("user_cvs")
      .select("structured_data, photo_storage_path")
      .eq("id", userCvId)
      .eq("user_id", user.id)
      .single();

    if (cvErr || !userCv) {
      return NextResponse.json({ error: "User CV not found" }, { status: 404 });
    }

    // Get photo signed URL if present
    let photoUrl: string | undefined;
    if (userCv.photo_storage_path) {
      const { data: photoData } = await supabase.storage
        .from("cv-photos")
        .createSignedUrl(userCv.photo_storage_path, 3600);
      if (photoData?.signedUrl) photoUrl = photoData.signedUrl;
    }

    // Tailor CV once with Claude
    const anthropic = getAnthropic();
    const message = await anthropic.messages.create({
      model: "claude-opus-4-5",
      max_tokens: 4000,
      system: TAILOR_CV_SYSTEM_PROMPT + "\n\nReturn ONLY valid JSON. No markdown fences, no explanation.",
      messages: [
        {
          role: "user",
          content: buildTailoringUserPrompt(
            userCv.structured_data,
            ref.job_description ?? "",
            ref.job_title ?? undefined,
            ref.company_name ?? undefined
          ),
        },
      ],
    });

    const textBlock = message.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") throw new Error("No response from Claude");

    const raw = textBlock.text
      .replace(/^```(?:json)?\n?/i, "")
      .replace(/\n?```$/i, "")
      .trim();
    const tailoredData = ParsedCVSchema.parse(JSON.parse(raw));
    const wordCount = JSON.stringify(tailoredData).split(/\s+/).length;

    // Render a PDF for each template and save
    const results: { generatedCV: Record<string, unknown>; pdfUrl: string | null }[] = [];

    for (const sourceCv of sourceCvs) {
      const TemplateComponent = TEMPLATE_MAP[sourceCv.template_id as TemplateId];
      if (!TemplateComponent) continue;

      const accentColor = sourceCv.accent_color ?? undefined;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pdfBuffer = await renderToBuffer(
        React.createElement(TemplateComponent, { data: tailoredData, photoUrl, accentColor }) as any
      );

      const fileName = `${user.id}/${uuidv4()}.pdf`;
      await supabase.storage
        .from("generated-cvs")
        .upload(fileName, pdfBuffer, { contentType: "application/pdf" });

      const { data: signedData } = await supabase.storage
        .from("generated-cvs")
        .createSignedUrl(fileName, 86400);

      const { data: newCv } = await supabase
        .from("generated_cvs")
        .insert({
          user_id: user.id,
          job_title: ref.job_title,
          company_name: ref.company_name,
          job_url: ref.job_url,
          job_description: ref.job_description,
          template_id: sourceCv.template_id,
          tailored_data: tailoredData,
          photo_storage_path: userCv.photo_storage_path ?? null,
          pdf_storage_path: fileName,
          pdf_url: signedData?.signedUrl ?? null,
          word_count: wordCount,
          accent_color: accentColor ?? null,
        })
        .select()
        .single();

      results.push({ generatedCV: newCv, pdfUrl: signedData?.signedUrl ?? null });
    }

    return NextResponse.json({ results });
  } catch (err) {
    console.error("[refresh-cvs]", err);
    return NextResponse.json({ error: "Failed to refresh CVs" }, { status: 500 });
  }
}
