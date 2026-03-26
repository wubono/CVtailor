export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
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
import type { ParsedCV } from "@/types";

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
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { cvId, templateId } = await req.json();
    if (!cvId || !templateId)
      return NextResponse.json({ error: "Missing fields" }, { status: 400 });

    // Fetch the existing generated CV
    const { data: existing, error: fetchError } = await supabase
      .from("generated_cvs")
      .select("*")
      .eq("id", cvId)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !existing)
      return NextResponse.json({ error: "CV not found" }, { status: 404 });

    const TemplateComponent = TEMPLATE_MAP[templateId as string];
    if (!TemplateComponent)
      return NextResponse.json({ error: "Invalid template" }, { status: 400 });

    const tailoredData = ParsedCVSchema.parse(existing.tailored_data);
    const accentColor = existing.accent_color ?? undefined;

    // Get photo signed URL if exists
    let photoUrl: string | undefined;
    if (existing.photo_storage_path) {
      const { data: photoSigned } = await supabase.storage
        .from("cv-photos")
        .createSignedUrl(existing.photo_storage_path, 3600);
      photoUrl = photoSigned?.signedUrl;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pdfBuffer = await renderToBuffer(
      React.createElement(TemplateComponent, { data: tailoredData, photoUrl, accentColor }) as any
    );

    const fileName = `${user.id}/${uuidv4()}.pdf`;
    const { error: uploadError } = await supabase.storage
      .from("generated-cvs")
      .upload(fileName, pdfBuffer, { contentType: "application/pdf" });
    if (uploadError) throw uploadError;

    const { data: signedData } = await supabase.storage
      .from("generated-cvs")
      .createSignedUrl(fileName, 86400);

    const wordCount = JSON.stringify(tailoredData).split(/\s+/).length;

    const { data: newCV, error: dbError } = await supabase
      .from("generated_cvs")
      .insert({
        user_id: user.id,
        job_title: existing.job_title,
        company_name: existing.company_name,
        job_url: existing.job_url,
        job_description: existing.job_description,
        template_id: templateId,
        tailored_data: tailoredData,
        photo_storage_path: existing.photo_storage_path ?? null,
        pdf_storage_path: fileName,
        pdf_url: signedData?.signedUrl ?? null,
        word_count: wordCount,
        accent_color: accentColor ?? null,
      })
      .select()
      .single();

    if (dbError) throw dbError;

    return NextResponse.json({ generatedCV: newCV, pdfUrl: signedData?.signedUrl });
  } catch (err) {
    console.error("[render-cv]", err);
    return NextResponse.json({ error: "Failed to render CV" }, { status: 500 });
  }
}
