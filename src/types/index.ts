import { z } from "zod";

// ── Zod Schemas (source of truth) ────────────────────────────

export const CVContactInfoSchema = z.object({
  name: z.string(),
  email: z.string(),
  phone: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  linkedin: z.string().nullable().optional(),
  github: z.string().nullable().optional(),
  website: z.string().nullable().optional(),
  photo: z.string().nullable().optional(),
});

export const CVExperienceSchema = z.object({
  id: z.string(),
  company: z.string(),
  title: z.string(),
  location: z.string().nullable().optional(),
  startDate: z.string(),
  endDate: z.string().nullable().optional(),
  current: z.boolean(),
  bullets: z.array(z.string()),
  paragraphDescription: z.string().nullable().optional(),
  convertToBullets: z.boolean().nullable().optional(),
});

export const CVEducationSchema = z.object({
  id: z.string(),
  institution: z.string(),
  degree: z.string(),
  field: z.string().nullable().optional(),
  startDate: z.string(),
  endDate: z.string().nullable().optional(),
  current: z.boolean(),
  gpa: z.string().nullable().optional(),
  highlights: z.array(z.string()).nullable().optional(),
});

export const CVProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  technologies: z.array(z.string()),
  url: z.string().nullable().optional(),
  bullets: z.array(z.string()).nullable().optional(),
});

export const CVCertificationSchema = z.object({
  id: z.string(),
  name: z.string(),
  issuer: z.string(),
  date: z.string(),
  url: z.string().nullable().optional(),
});

export const ParsedCVSchema = z.object({
  contact: CVContactInfoSchema,
  summary: z.string().nullable().optional(),
  experience: z.array(CVExperienceSchema),
  education: z.array(CVEducationSchema),
  skills: z.object({
    technical: z.array(z.string()),
    soft: z.array(z.string()).nullable().optional(),
    languages: z.array(z.string()).nullable().optional(),
  }),
  projects: z.array(CVProjectSchema).nullable().optional(),
  certifications: z.array(CVCertificationSchema).nullable().optional(),
  interests: z.string().nullable().optional(),
});

// ── TypeScript Types ─────────────────────────────────────────

export type CVContactInfo = z.infer<typeof CVContactInfoSchema>;
export type CVExperience = z.infer<typeof CVExperienceSchema>;
export type CVEducation = z.infer<typeof CVEducationSchema>;
export type CVProject = z.infer<typeof CVProjectSchema>;
export type CVCertification = z.infer<typeof CVCertificationSchema>;
export type ParsedCV = z.infer<typeof ParsedCVSchema>;

export type TemplateId = "hello" | "creative" | "editorial" | "structured" | "bold" | "classic" | "modern" | "minimal";

// ── Database Row Types ────────────────────────────────────────

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserCV {
  id: string;
  user_id: string;
  name: string;
  is_default: boolean;
  raw_text: string | null;
  structured_data: ParsedCV;
  source_file_url: string | null;
  source_filename: string | null;
  source_mimetype: string | null;
  photo_storage_path: string | null;
  last_parsed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface GeneratedCV {
  id: string;
  user_id: string;
  job_title: string | null;
  company_name: string | null;
  job_url: string | null;
  job_description: string | null;
  template_id: TemplateId;
  tailored_data: ParsedCV;
  pdf_url: string | null;
  pdf_storage_path: string | null;
  word_count: number | null;
  accent_color: string | null;
  language: string | null;
  created_at: string;
}

// ── API Request/Response Types ────────────────────────────────

export interface FetchJobResponse {
  jobTitle: string | null;
  companyName: string | null;
  description: string;
  source: "url" | "text";
  blocked?: boolean;
}

export interface GenerateCVRequest {
  userCvId: string;
  jobDescription: string;
  jobTitle?: string;
  companyName?: string;
  jobUrl?: string;
  templateId: TemplateId;
  accentColor?: string;
  language?: string;
}

// ── UI State Types ─────────────────────────────────────────────

export type UploadStatus = "idle" | "uploading" | "parsing" | "success" | "error";
export type GenerateStatus =
  | "idle"
  | "fetching-job"
  | "generating"
  | "rendering-pdf"
  | "saving"
  | "success"
  | "error";
