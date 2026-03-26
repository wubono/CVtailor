"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import {
  Link2,
  AlignLeft,
  Wand2,
  Loader2,
  Download,
  CheckCircle2,
  ArrowRight,
  FileText,
  AlertCircle,
  ExternalLink,
  Briefcase,
  Palette,
  Globe,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { TemplateId, GeneratedCV, UserCV } from "@/types";
import Link from "next/link";

type InputMode = "url" | "text";
type Status = "idle" | "fetching" | "ready" | "generating" | "success" | "error";

const LANGUAGES = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "pl", label: "Polish", flag: "🇵🇱" },
  { code: "es", label: "Spanish", flag: "🇪🇸" },
];

const TEMPLATES: { id: TemplateId; name: string; desc: string; defaultColor: string }[] = [
  {
    id: "hello",
    name: "Hello",
    desc: "Two-column with sidebar, bold greeting header",
    defaultColor: "#1B2A6B",
  },
  {
    id: "creative",
    name: "Creative",
    desc: "Card-based layout with vibrant accents",
    defaultColor: "#84CC16",
  },
  {
    id: "editorial",
    name: "Editorial",
    desc: "Big title header, magazine-style layout",
    defaultColor: "#7C3AED",
  },
  {
    id: "structured",
    name: "Structured",
    desc: "Architectural two-column with bold labels",
    defaultColor: "#D97706",
  },
  {
    id: "bold",
    name: "Bold",
    desc: "Typographic split-name, editorial feel",
    defaultColor: "#111827",
  },
];

const COLOR_PRESETS = [
  "#1B2A6B", "#2563EB", "#059669", "#7C3AED",
  "#DC2626", "#D97706", "#0F172A", "#84CC16",
];

function StatusBadge({ status }: { status: Status }) {
  const map: Record<Status, { label: string; color: string }> = {
    idle: { label: "Ready", color: "bg-[var(--surface-2)] text-[var(--text-muted)]" },
    fetching: { label: "Loading job…", color: "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400" },
    ready: { label: "Job loaded", color: "bg-accent/10 text-accent" },
    generating: { label: "Generating…", color: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400" },
    success: { label: "Done!", color: "bg-accent/10 text-accent" },
    error: { label: "Error", color: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400" },
  };
  const m = map[status];
  return (
    <span className={cn("text-xs font-medium px-2.5 py-1 rounded-full", m.color)}>
      {m.label}
    </span>
  );
}

export default function GeneratePage() {
  const [mode, setMode] = useState<InputMode>("url");
  const [url, setUrl] = useState("");
  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [jobData, setJobData] = useState<{ title?: string; company?: string; description: string } | null>(null);
  const [template, setTemplate] = useState<TemplateId>("hello");
  const [accentColor, setAccentColor] = useState(TEMPLATES[0].defaultColor);
  const [language, setLanguage] = useState("en");
  const [result, setResult] = useState<GeneratedCV | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [savedCVs, setSavedCVs] = useState<UserCV[]>([]);
  const [selectedCVId, setSelectedCVId] = useState<string>("");
  const supabase = createClient();

  useEffect(() => {
    async function loadCVs() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("user_cvs")
        .select("id, name, is_default")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });
      if (data && data.length > 0) {
        setSavedCVs(data as UserCV[]);
        const def = data.find((c) => c.is_default) ?? data[0];
        setSelectedCVId(def.id);
      }
    }
    loadCVs();
  }, []);

  async function loadJob() {
    if (mode === "url" && !url.trim()) return;
    if (mode === "text" && !text.trim()) return;

    setStatus("fetching");
    try {
      const res = await fetch("/api/fetch-job", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "url" ? { url } : { rawText: text }),
      });
      const data = await res.json();

      if (data.blocked || !data.description) {
        if (mode === "url") {
          toast.error("Could not load the job posting. Please paste the description manually.");
          setMode("text");
          setStatus("idle");
          return;
        }
      }

      setJobData({
        title: data.jobTitle ?? undefined,
        company: data.companyName ?? undefined,
        description: data.description,
      });
      setStatus("ready");
      toast.success("Job description loaded!");
    } catch {
      toast.error("Failed to load job. Please try manually.");
      setStatus("error");
    }
  }

  async function generateCV() {
    if (!jobData) return;

    setStatus("generating");
    try {
      if (!selectedCVId) {
        toast.error("Please upload and save your CV first.");
        setStatus("error");
        return;
      }

      const res = await fetch("/api/generate-cv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userCvId: selectedCVId,
          jobDescription: jobData.description,
          jobTitle: jobData.title,
          companyName: jobData.company,
          jobUrl: mode === "url" ? url : undefined,
          templateId: template,
          accentColor,
          language,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      setResult(data.generatedCV);
      setPdfUrl(data.pdfUrl);
      setStatus("success");
      toast.success("CV generated and saved to your library!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Generation failed");
      setStatus("error");
    }
  }

  function reset() {
    setStatus("idle");
    setJobData(null);
    setUrl("");
    setText("");
    setResult(null);
    setPdfUrl(null);
  }

  const isLoading = status === "fetching" || status === "generating";

  return (
    <div className="space-y-8 max-w-2xl">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--text)]">Generate CV</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Enter a job posting and we'll tailor your CV to it with AI.
          </p>
        </div>
        <StatusBadge status={status} />
      </div>

      {status === "success" && result ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="card p-8 text-center space-y-5"
        >
          <div className="w-14 h-14 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto">
            <CheckCircle2 size={28} className="text-accent" />
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold text-[var(--text)]">
              Your tailored CV is ready!
            </h2>
            {(result.job_title || result.company_name) && (
              <p className="text-sm text-[var(--text-muted)] mt-1">
                {result.job_title}{result.company_name ? ` at ${result.company_name}` : ""}
              </p>
            )}
            <p className="text-xs text-[var(--text-subtle)] mt-1">
              Saved to your CV Library · Template: {result.template_id}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            {pdfUrl && (
              <a href={pdfUrl} download target="_blank" rel="noopener" className="btn-primary">
                <Download size={15} /> Download PDF
              </a>
            )}
            <Link href="/cv-list" className="btn-secondary">
              <FileText size={15} /> View Library
            </Link>
            <button onClick={reset} className="btn-secondary">
              Generate another
            </button>
          </div>
        </motion.div>
      ) : (
        <div className="space-y-6">
          {/* CV selector (only if multiple CVs) */}
          {savedCVs.length > 1 && (
            <div className="card p-5 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                  <FileText size={13} className="text-accent" />
                </div>
                <h2 className="font-medium text-[var(--text)]">Select CV</h2>
              </div>
              <div className="flex gap-2 flex-wrap">
                {savedCVs.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCVId(c.id)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-sm border transition-all",
                      selectedCVId === c.id
                        ? "border-accent bg-accent/5 text-accent font-medium"
                        : "border-[var(--border)] text-[var(--text-muted)] hover:border-accent/40"
                    )}
                  >
                    {c.name}
                    {c.is_default && <span className="ml-1.5 text-xs opacity-60">(default)</span>}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Language picker — always visible */}
          <div className="card p-5 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                <Globe size={13} className="text-accent" />
              </div>
              <h2 className="font-medium text-[var(--text)]">Output Language</h2>
            </div>
            <div className="flex gap-2 flex-wrap">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => setLanguage(lang.code)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-sm border transition-all flex items-center gap-1.5",
                    language === lang.code
                      ? "border-accent bg-accent/5 text-accent font-medium"
                      : "border-[var(--border)] text-[var(--text-muted)] hover:border-accent/40"
                  )}
                >
                  <span className="text-base leading-none">{lang.flag}</span>
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          {/* Step 1: Job input */}
          <div className="card p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                <Briefcase size={13} className="text-accent" />
              </div>
              <h2 className="font-medium text-[var(--text)]">Job Description</h2>
            </div>

            {/* Mode toggle */}
            <div className="flex gap-1 p-1 bg-[var(--surface-2)] rounded-xl w-fit">
              {[
                { value: "url", icon: Link2, label: "Paste URL" },
                { value: "text", icon: AlignLeft, label: "Paste text" },
              ].map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => { setMode(opt.value as InputMode); setStatus("idle"); setJobData(null); }}
                  className={cn(
                    "flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150",
                    mode === opt.value
                      ? "bg-[var(--bg)] text-[var(--text)] shadow-sm"
                      : "text-[var(--text-muted)] hover:text-[var(--text)]"
                  )}
                >
                  <opt.icon size={13} /> {opt.label}
                </button>
              ))}
            </div>

            {mode === "url" ? (
              <div className="flex gap-2">
                <input
                  type="url"
                  value={url}
                  onChange={(e) => { setUrl(e.target.value); setStatus("idle"); setJobData(null); }}
                  placeholder="https://company.com/jobs/..."
                  className="input-base flex-1"
                  disabled={isLoading}
                />
                <button
                  onClick={loadJob}
                  disabled={isLoading || !url.trim()}
                  className="btn-primary px-4 shrink-0"
                >
                  {status === "fetching" ? <Loader2 size={15} className="animate-spin" /> : <ArrowRight size={15} />}
                  Fetch
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <textarea
                  value={text}
                  onChange={(e) => { setText(e.target.value); setStatus("idle"); setJobData(null); }}
                  placeholder="Paste the full job description here…"
                  className="input-base h-36 resize-none"
                  disabled={isLoading}
                />
                <button
                  onClick={loadJob}
                  disabled={isLoading || !text.trim()}
                  className="btn-primary"
                >
                  {status === "fetching" ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
                  Confirm description
                </button>
              </div>
            )}

            {/* Job preview */}
            <AnimatePresence>
              {jobData && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 rounded-xl bg-accent/5 border border-accent/20 space-y-1"
                >
                  <div className="flex items-center gap-2 text-accent text-sm font-medium">
                    <CheckCircle2 size={14} />
                    Job loaded
                  </div>
                  {(jobData.title || jobData.company) && (
                    <p className="text-sm text-[var(--text)]">
                      <strong>{jobData.title}</strong>
                      {jobData.company ? ` — ${jobData.company}` : ""}
                    </p>
                  )}
                  <p className="text-xs text-[var(--text-muted)] line-clamp-2">
                    {jobData.description.slice(0, 200)}…
                  </p>
                  {mode === "url" && url && (
                    <a href={url} target="_blank" rel="noopener" className="text-xs text-accent flex items-center gap-1 mt-1 hover:underline">
                      <ExternalLink size={11} /> View original posting
                    </a>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Step 2: Template + Color */}
          <AnimatePresence>
            {jobData && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="card p-6 space-y-5"
              >
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full bg-accent/10 flex items-center justify-center shrink-0">
                    <span className="text-xs font-bold text-accent">2</span>
                  </div>
                  <h2 className="font-medium text-[var(--text)]">Choose Template</h2>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {TEMPLATES.map((t) => {
                    const isAvailable = true;
                    return (
                      <button
                        key={t.id}
                        onClick={() => {
                          if (!isAvailable) return;
                          setTemplate(t.id);
                          setAccentColor(t.defaultColor);
                        }}
                        disabled={!isAvailable}
                        className={cn(
                          "p-4 rounded-xl border-2 text-left transition-all duration-150 relative",
                          !isAvailable && "opacity-40 cursor-not-allowed",
                          template === t.id
                            ? "border-accent bg-accent/5"
                            : "border-[var(--border)] hover:border-accent/40 hover:bg-[var(--surface)]"
                        )}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: t.defaultColor }} />
                          <p className={cn("font-medium text-sm", template === t.id ? "text-accent" : "text-[var(--text)]")}>
                            {t.name}
                          </p>
                        </div>
                        <p className="text-xs text-[var(--text-subtle)] leading-relaxed">{t.desc}</p>
                        {!isAvailable && (
                          <span className="absolute top-2 right-2 text-[9px] font-medium px-1.5 py-0.5 rounded bg-[var(--surface-2)] text-[var(--text-subtle)]">
                            Soon
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Accent color picker */}
                <div className="space-y-2.5 pt-1 border-t border-[var(--border)]">
                  <div className="flex items-center gap-2 text-sm font-medium text-[var(--text)]">
                    <Palette size={14} className="text-[var(--text-muted)]" />
                    Accent colour
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {COLOR_PRESETS.map((c) => (
                      <button
                        key={c}
                        onClick={() => setAccentColor(c)}
                        title={c}
                        className={cn(
                          "w-7 h-7 rounded-full border-2 transition-all",
                          accentColor === c ? "border-[var(--text)] scale-110" : "border-transparent hover:scale-105"
                        )}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                    <label className="relative w-7 h-7 rounded-full overflow-hidden border-2 border-dashed border-[var(--border)] hover:border-accent cursor-pointer transition-colors" title="Custom colour">
                      <input
                        type="color"
                        value={accentColor}
                        onChange={(e) => setAccentColor(e.target.value)}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                      />
                      <div className="w-full h-full flex items-center justify-center">
                        <Palette size={11} className="text-[var(--text-muted)]" />
                      </div>
                    </label>
                    <span className="text-xs text-[var(--text-subtle)] font-mono">{accentColor}</span>
                  </div>
                </div>

              </motion.div>
            )}
          </AnimatePresence>

          {/* Step 3: Generate */}
          <AnimatePresence>
            {jobData && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <button
                  onClick={generateCV}
                  disabled={isLoading}
                  className="btn-primary w-full py-3.5 text-base"
                >
                  {status === "generating" ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      Generating your tailored CV…
                    </>
                  ) : (
                    <>
                      <Wand2 size={17} />
                      Generate CV
                    </>
                  )}
                </button>
                {status === "generating" && (
                  <p className="text-xs text-[var(--text-subtle)] text-center mt-2">
                    This takes 15–30 seconds. Sit tight!
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {status === "error" && (
            <div className="flex items-center gap-2.5 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
              <AlertCircle size={16} className="shrink-0" />
              Something went wrong. Please try again.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
