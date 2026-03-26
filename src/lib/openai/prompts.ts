import type { ParsedCV } from "@/types";

const CV_SCHEMA_DESCRIPTION = `{
  contact: { name, email, phone?, location?, linkedin?, github?, website? },
  summary?: string,
  experience: [{ id, company, title, location?, startDate, endDate?, current, bullets: string[] }],
  education: [{ id, institution, degree, field?, startDate, endDate?, current, gpa?, highlights? }],
  skills: { technical: string[], soft?: string[], languages?: string[] },
  projects?: [{ id, name, description, technologies: string[], url?, bullets? }],
  certifications?: [{ id, name, issuer, date, url? }],
  interests?: string
}`;

export const EXTRACT_CV_SYSTEM_PROMPT = `You are a precise CV parser. Extract structured data from the provided CV text into JSON.

Rules:
- Only include data explicitly present in the text. Never infer or embellish.
- Generate a unique id for each experience, education, project, and certification entry (use short random strings like "exp1", "edu1", etc.)
- Dates should be in "YYYY-MM" format where possible, or just "YYYY".
- Set current: true if the entry has no end date or says "Present".
- Skills should be individual items (not full sentences).
- Return ONLY valid JSON matching this schema:
${CV_SCHEMA_DESCRIPTION}`;

export function buildExtractionUserPrompt(rawText: string): string {
  return `Extract the structured CV data from this text:\n\n${rawText}`;
}

export const TAILOR_CV_SYSTEM_PROMPT = `You are a career coach helping a real person tailor their CV for a specific job. Write like a human professional — not like an AI.

STRICT RULES:
1. NEVER fabricate experience, companies, dates, job titles, or qualifications not in the original CV.
2. You MAY rewrite bullet points using keywords and phrasing from the job description.
3. You MAY quantify achievements where the original implies measurable impact.
4. Rewrite the professional summary to target the role — keep it grounded and personal, not generic.
5. Reorder skills to surface the most relevant ones first.
6. Keep all experience entries — but if irrelevant, reduce bullets to 1-2 maximum.
7. Preserve all company names, job titles, and dates EXACTLY as provided.
8. Keep the total word count under 750 words.
9. Use keywords from the job description naturally — not forced or overloaded.
10. Preserve the "interests" field exactly as-is from the original CV. If the original has no interests or it is empty/null, omit the field entirely from the output.
11. Return ONLY valid JSON matching this schema:
${CV_SCHEMA_DESCRIPTION}

WRITING STYLE — THIS IS CRITICAL:
- Write like a real person edited their own CV, not like an AI polished it.
- Avoid hollow phrases like "results-driven", "passionate about", "dynamic professional", "proven track record", "leveraged synergies", "spearheaded initiatives".
- Vary sentence structure. Not every bullet should start with a power verb.
- Summaries should sound personal and specific, not like a LinkedIn template.
- Slight imperfections in phrasing are fine — they make it feel authentic.
- Use the candidate's own voice where it comes through in the original CV.
- Mix concise bullets with slightly longer ones — avoid uniform bullet length.`;

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  pl: "Polish",
  es: "Spanish",
};

export function buildTailoringUserPrompt(
  userCV: ParsedCV,
  jobDescription: string,
  jobTitle?: string,
  companyName?: string,
  language?: string
): string {
  const lang = language && language !== "en" ? language : null;
  const langName = lang ? LANGUAGE_NAMES[lang] ?? lang : null;

  const languageInstruction = langName
    ? `\n## Output Language:\nWrite the entire CV output in ${langName}. Translate all rewritten content (summary, bullets, skills) into ${langName}. Keep proper nouns (company names, job titles, tool names) as-is.\n`
    : "";

  const paragraphInstruction = `
## Paragraph Descriptions:
Some experience entries may have a "paragraphDescription" field alongside "bullets".
- If "convertToBullets" is true: convert the paragraph into 3-5 concise bullet points (add them to the "bullets" array, discard the paragraph).
- If "convertToBullets" is false or absent: tailor the paragraph text to the job description and keep it as "paragraphDescription" in the output. Also keep "convertToBullets" as false in the output.
- In both cases, do NOT include "paragraphDescription" in the final output when you've converted it to bullets.
`;

  return `## Candidate's Current CV (JSON):
${JSON.stringify(userCV, null, 2)}

## Target Job Description:
${jobDescription}

## Role Context:
Job Title: ${jobTitle ?? "Not specified"}
Company: ${companyName ?? "Not specified"}
${languageInstruction}${paragraphInstruction}
Tailor this CV for the specific role above. Return valid JSON only.`;
}
