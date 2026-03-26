import { getAnthropic } from "@/lib/anthropic/client";
import {
  EXTRACT_CV_SYSTEM_PROMPT,
  buildExtractionUserPrompt,
} from "@/lib/openai/prompts";
import { ParsedCVSchema, type ParsedCV } from "@/types";
import { v4 as uuidv4 } from "uuid";

function ensureIds(cv: ParsedCV): ParsedCV {
  return {
    ...cv,
    experience: cv.experience.map((e) => ({ ...e, id: e.id || uuidv4() })),
    education: cv.education.map((e) => ({ ...e, id: e.id || uuidv4() })),
    projects: cv.projects?.map((p) => ({ ...p, id: p.id || uuidv4() })),
    certifications: cv.certifications?.map((c) => ({
      ...c,
      id: c.id || uuidv4(),
    })),
  };
}

export async function extractCVStructure(rawText: string): Promise<ParsedCV> {
  const anthropic = getAnthropic();

  const response = await anthropic.messages.create({
    model: "claude-haiku-4-5",
    max_tokens: 3000,
    system: EXTRACT_CV_SYSTEM_PROMPT + "\n\nReturn ONLY valid JSON. No markdown fences, no explanation.",
    messages: [
      { role: "user", content: buildExtractionUserPrompt(rawText) },
    ],
  });

  const block = response.content.find((b) => b.type === "text");
  if (!block || block.type !== "text") throw new Error("No response from Claude");

  // Strip accidental markdown code fences if present
  const raw = block.text.replace(/^```(?:json)?\n?/i, "").replace(/\n?```$/i, "").trim();

  const parsed = JSON.parse(raw);
  const validated = ParsedCVSchema.parse(parsed);
  return ensureIds(validated);
}
