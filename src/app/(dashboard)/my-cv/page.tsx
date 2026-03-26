"use client";

import { useState, useEffect, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import {
  Upload,
  Loader2,
  Plus,
  Trash2,
  Save,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Star,
  Camera,
  User,
  X,
  Pencil,
  ArrowLeft,
  FileText,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ParsedCV, CVExperience, CVEducation, UserCV } from "@/types";
import { v4 as uuidv4 } from "uuid";
import { format } from "date-fns";

const EMPTY_CV: ParsedCV = {
  contact: { name: "", email: "", phone: "", location: "" },
  summary: "",
  experience: [],
  education: [],
  skills: { technical: [], soft: [] },
  certifications: [],
  interests: "",
};

type UploadState = "idle" | "uploading" | "parsing" | "error";
type View = "list" | "edit";

// ── Shared sub-components ──────────────────────────────────────

function TagInput({ tags, onChange, placeholder }: { tags: string[]; onChange: (t: string[]) => void; placeholder?: string }) {
  const [input, setInput] = useState("");
  function add() {
    const t = input.trim();
    if (t && !tags.includes(t)) onChange([...tags, t]);
    setInput("");
  }
  return (
    <div className="flex flex-wrap gap-2 p-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] min-h-[48px] focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/10 transition-all">
      {tags.map((tag) => (
        <span key={tag} className="inline-flex items-center gap-1 bg-accent/10 text-accent text-xs font-medium px-2.5 py-1 rounded-lg">
          {tag}
          <button onClick={() => onChange(tags.filter((t) => t !== tag))} type="button"><Trash2 size={10} /></button>
        </span>
      ))}
      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } }}
        onBlur={add}
        placeholder={tags.length === 0 ? placeholder : ""}
        className="flex-1 min-w-[120px] outline-none bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)]"
      />
    </div>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <div className="flex items-center gap-2 mt-2">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
          checked ? "bg-accent" : "bg-[var(--border)]"
        )}
      >
        <span className={cn("pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow ring-0 transition-transform duration-200", checked ? "translate-x-4" : "translate-x-0")} />
      </button>
      <span className="text-xs text-[var(--text-muted)]">{label}</span>
    </div>
  );
}

function ExperienceCard({ exp, onUpdate, onRemove }: { exp: CVExperience; onUpdate: (e: CVExperience) => void; onRemove: () => void }) {
  const [open, setOpen] = useState(true);
  function field(key: keyof CVExperience, val: string | boolean | null) { onUpdate({ ...exp, [key]: val }); }
  function updateBullet(i: number, val: string) { const b = [...exp.bullets]; b[i] = val; onUpdate({ ...exp, bullets: b }); }
  function addBullet() { onUpdate({ ...exp, bullets: [...exp.bullets, ""] }); }
  function removeBullet(i: number) { onUpdate({ ...exp, bullets: exp.bullets.filter((_, idx) => idx !== i) }); }

  return (
    <div className="card overflow-hidden">
      <button type="button" onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-5 py-4 hover:bg-[var(--surface-2)] transition-colors">
        <div className="text-left">
          <p className="text-sm font-medium text-[var(--text)]">{exp.title || "New Position"}{exp.company ? ` @ ${exp.company}` : ""}</p>
          <p className="text-xs text-[var(--text-subtle)]">{exp.startDate || "Start"} – {exp.current ? "Present" : exp.endDate || "End"}</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={(e) => { e.stopPropagation(); onRemove(); }} className="w-7 h-7 rounded-lg text-[var(--text-subtle)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center justify-center transition-colors">
            <Trash2 size={13} />
          </button>
          {open ? <ChevronUp size={15} className="text-[var(--text-subtle)]" /> : <ChevronDown size={15} className="text-[var(--text-subtle)]" />}
        </div>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
            <div className="px-5 pb-5 border-t border-[var(--border)] pt-4 grid grid-cols-2 gap-4">
              <div><label className="label">Job Title *</label><input className="input-base" value={exp.title} onChange={(e) => field("title", e.target.value)} placeholder="Software Engineer" /></div>
              <div><label className="label">Company *</label><input className="input-base" value={exp.company} onChange={(e) => field("company", e.target.value)} placeholder="Acme Inc." /></div>
              <div><label className="label">Start Date</label><input className="input-base" value={exp.startDate} onChange={(e) => field("startDate", e.target.value)} placeholder="2021-03" /></div>
              <div>
                <label className="label">End Date</label>
                <input className="input-base" value={exp.endDate ?? ""} onChange={(e) => field("endDate", e.target.value)} placeholder="2024-01" disabled={exp.current} />
                <Toggle checked={exp.current} onChange={(v) => { field("current", v); if (v) field("endDate", ""); }} label="Current role" />
              </div>
              <div className="col-span-2"><label className="label">Location</label><input className="input-base" value={exp.location ?? ""} onChange={(e) => field("location", e.target.value)} placeholder="London, UK" /></div>

              {/* Paragraph description — always visible */}
              <div className="col-span-2 space-y-2">
                <label className="label">Description <span className="font-normal text-[var(--text-subtle)]">(optional prose)</span></label>
                <textarea
                  className="input-base h-28 resize-none"
                  value={exp.paragraphDescription ?? ""}
                  onChange={(e) => field("paragraphDescription", e.target.value)}
                  placeholder="Describe your responsibilities in a paragraph… (optional — use bullets below if you prefer)"
                />
                <Toggle
                  checked={exp.convertToBullets ?? false}
                  onChange={(v) => field("convertToBullets", v)}
                  label="Convert to bullet points when generating CV"
                />
                <p className="text-xs text-[var(--text-subtle)]">
                  {exp.convertToBullets
                    ? "AI will convert this paragraph into bullet points during generation."
                    : "AI will tailor this paragraph to match the job description and keep it as prose."}
                </p>
              </div>

              <div className="col-span-2">
                <label className="label">Responsibilities & Achievements <span className="font-normal text-[var(--text-subtle)]">(bullet points)</span></label>
                <div className="space-y-2">
                  {exp.bullets.map((b, i) => (
                    <div key={i} className="flex gap-2">
                      <input className="input-base flex-1" value={b} onChange={(e) => updateBullet(i, e.target.value)} placeholder="Describe an achievement…" />
                      <button type="button" onClick={() => removeBullet(i)} className="w-9 h-10 flex items-center justify-center text-[var(--text-subtle)] hover:text-red-500 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/20 shrink-0 transition-colors"><Trash2 size={13} /></button>
                    </div>
                  ))}
                  <button type="button" onClick={addBullet} className="text-xs text-accent font-medium flex items-center gap-1.5 hover:underline"><Plus size={12} /> Add bullet</button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function EducationCard({ edu, onUpdate, onRemove }: { edu: CVEducation; onUpdate: (e: CVEducation) => void; onRemove: () => void }) {
  const [open, setOpen] = useState(true);
  function field(key: keyof CVEducation, val: string | boolean) { onUpdate({ ...edu, [key]: val }); }
  return (
    <div className="card overflow-hidden">
      <button type="button" onClick={() => setOpen(!open)} className="w-full flex items-center justify-between px-5 py-4 hover:bg-[var(--surface-2)] transition-colors">
        <div className="text-left">
          <p className="text-sm font-medium text-[var(--text)]">{edu.degree || "Degree"}{edu.field ? ` in ${edu.field}` : ""}</p>
          <p className="text-xs text-[var(--text-subtle)]">{edu.institution || "Institution"}</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={(e) => { e.stopPropagation(); onRemove(); }} className="w-7 h-7 rounded-lg text-[var(--text-subtle)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center justify-center transition-colors"><Trash2 size={13} /></button>
          {open ? <ChevronUp size={15} className="text-[var(--text-subtle)]" /> : <ChevronDown size={15} className="text-[var(--text-subtle)]" />}
        </div>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
            <div className="px-5 pb-5 border-t border-[var(--border)] pt-4 grid grid-cols-2 gap-4">
              <div><label className="label">Degree *</label><input className="input-base" value={edu.degree} onChange={(e) => field("degree", e.target.value)} placeholder="Bachelor of Science" /></div>
              <div><label className="label">Field of Study</label><input className="input-base" value={edu.field ?? ""} onChange={(e) => field("field", e.target.value)} placeholder="Computer Science" /></div>
              <div className="col-span-2"><label className="label">Institution *</label><input className="input-base" value={edu.institution} onChange={(e) => field("institution", e.target.value)} placeholder="University of Oxford" /></div>
              <div><label className="label">Start Date</label><input className="input-base" value={edu.startDate} onChange={(e) => field("startDate", e.target.value)} placeholder="2017-09" /></div>
              <div>
                <label className="label">End Date</label>
                <input className="input-base" value={edu.endDate ?? ""} onChange={(e) => field("endDate", e.target.value)} placeholder="2021-07" disabled={edu.current} />
                <Toggle checked={edu.current} onChange={(v) => { field("current", v); if (v) field("endDate", ""); }} label="Currently studying" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────

export default function MyCVPage() {
  const [view, setView] = useState<View>("list");
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [savedCVs, setSavedCVs] = useState<UserCV[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [activeCV, setActiveCV] = useState<UserCV | null>(null);
  const [cv, setCV] = useState<ParsedCV>(EMPTY_CV);
  const [cvName, setCvName] = useState("My CV");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [settingDefaultId, setSettingDefaultId] = useState<string | null>(null);
  const supabase = createClient();

  // ── Load CVs ──────────────────────────────────────────────────
  async function loadSavedCVs() {
    setLoadingList(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("user_cvs")
        .select("id, name, is_default, created_at, updated_at, photo_storage_path, structured_data, user_id, raw_text, source_file_url, source_filename, source_mimetype, last_parsed_at")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });
      setSavedCVs((data as UserCV[]) ?? []);
    } catch {
      // silent
    } finally {
      setLoadingList(false);
    }
  }

  useEffect(() => { loadSavedCVs(); }, []);

  // ── Open edit view for an existing CV ─────────────────────────
  async function startEdit(userCV: UserCV) {
    setActiveCV(userCV);
    setCV(userCV.structured_data as ParsedCV);
    setCvName(userCV.name ?? "My CV");
    setPhotoFile(null);
    setPhotoPreview(null);
    if (userCV.photo_storage_path) {
      const { data } = await supabase.storage
        .from("cv-photos")
        .createSignedUrl(userCV.photo_storage_path, 3600);
      if (data?.signedUrl) setPhotoPreview(data.signedUrl);
    }
    setView("edit");
  }

  // ── Upload & parse a new CV file ─────────────────────────────
  const onDrop = useCallback(async (accepted: File[]) => {
    const file = accepted[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { toast.error("File too large. Max 10 MB."); return; }

    setUploadState("uploading");
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = (reader.result as string).split(",")[1];
      setUploadState("parsing");
      try {
        const res = await fetch("/api/parse-cv", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileBase64: base64, mimetype: file.type, filename: file.name }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        // Open edit view with parsed data (new, unsaved CV)
        setActiveCV(null);
        setCV(data.structured);
        setCvName("My CV");
        setPhotoFile(null);
        setPhotoPreview(null);
        setUploadState("idle");
        setView("edit");
        toast.success("CV parsed! Review and save your details.");
      } catch (err: unknown) {
        toast.error(err instanceof Error ? err.message : "Failed to parse CV");
        setUploadState("error");
      }
    };
    reader.readAsDataURL(file);
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
    },
    maxFiles: 1,
    disabled: uploadState === "uploading" || uploadState === "parsing",
  });

  // ── Photo upload ──────────────────────────────────────────────
  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { toast.error("Photo too large. Max 5 MB."); return; }
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result as string);
    reader.readAsDataURL(file);
  }

  // ── Save CV ───────────────────────────────────────────────────
  async function saveCV() {
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      await supabase.from("profiles").upsert({ id: user.id, email: user.email ?? "" }, { onConflict: "id" });

      // Upload photo if new one selected
      let photoStoragePath = activeCV?.photo_storage_path ?? null;
      if (photoFile) {
        const ext = photoFile.name.split(".").pop() ?? "jpg";
        const photoPath = `${user.id}/${uuidv4()}.${ext}`;
        const { error: photoErr } = await supabase.storage
          .from("cv-photos")
          .upload(photoPath, photoFile, { contentType: photoFile.type });
        if (!photoErr) {
          if (activeCV?.photo_storage_path) {
            await supabase.storage.from("cv-photos").remove([activeCV.photo_storage_path]);
          }
          photoStoragePath = photoPath;
        }
      }

      const basePayload = {
        user_id: user.id,
        structured_data: cv,
        last_parsed_at: new Date().toISOString(),
      };
      const extPayload = {
        ...basePayload,
        name: cvName || "My CV",
        photo_storage_path: photoStoragePath,
        is_default: savedCVs.length === 0 ? true : (activeCV?.is_default ?? false),
      };

      const isMissingColumn = (e: { code?: string; message?: string }) =>
        e.code === "42703" || e.message?.includes("column");
      const isUniqueViolation = (e: { code?: string; message?: string }) =>
        e.code === "23505" || e.message?.includes("duplicate");

      let savedRecord: UserCV;

      if (activeCV?.id) {
        const { user_id: _u, ...extUpdate } = extPayload;
        let { data, error } = await supabase
          .from("user_cvs").update(extUpdate).eq("id", activeCV.id).select().single();
        if (error && isMissingColumn(error)) {
          const { user_id: _u2, ...baseUpdate } = basePayload;
          ({ data, error } = await supabase
            .from("user_cvs").update(baseUpdate).eq("id", activeCV.id).select().single());
        }
        if (error) throw error;
        savedRecord = data as UserCV;
        setSavedCVs((prev) => prev.map((c) => c.id === savedRecord.id ? savedRecord : c));
      } else {
        let { data, error } = await supabase
          .from("user_cvs").insert(extPayload).select().single();

        if (error && isMissingColumn(error)) {
          ({ data, error } = await supabase
            .from("user_cvs").insert(basePayload).select().single());
        }
        if (error && isUniqueViolation(error)) {
          throw new Error(
            "Your database still has a unique constraint that prevents multiple CVs. " +
            "Run this SQL in Supabase → SQL Editor:\n\n" +
            "ALTER TABLE user_cvs DROP CONSTRAINT IF EXISTS user_cvs_user_id_key;"
          );
        }
        if (error) throw error;
        savedRecord = data as UserCV;
        setSavedCVs((prev) =>
          prev.some((c) => c.id === savedRecord.id)
            ? prev.map((c) => c.id === savedRecord.id ? savedRecord : c)
            : [savedRecord, ...prev]
        );
      }

      setActiveCV(savedRecord);
      setPhotoFile(null);
      toast.success("CV saved!");
      setView("list");
    } catch (err: unknown) {
      console.error("[saveCV]", err);
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  // ── Delete CV ─────────────────────────────────────────────────
  async function deleteCV(userCV: UserCV) {
    if (!confirm(`Delete "${userCV.name ?? "this CV"}"? This cannot be undone.`)) return;
    setDeletingId(userCV.id);
    try {
      if (userCV.photo_storage_path) {
        await supabase.storage.from("cv-photos").remove([userCV.photo_storage_path]);
      }
      const { error } = await supabase.from("user_cvs").delete().eq("id", userCV.id);
      if (error) throw error;
      setSavedCVs((prev) => prev.filter((c) => c.id !== userCV.id));
      toast.success("CV deleted");
    } catch {
      toast.error("Failed to delete");
    } finally {
      setDeletingId(null);
    }
  }

  // ── Set default ───────────────────────────────────────────────
  async function setDefault(cvId: string) {
    setSettingDefaultId(cvId);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      await supabase.from("user_cvs").update({ is_default: false }).eq("user_id", user.id);
      await supabase.from("user_cvs").update({ is_default: true }).eq("id", cvId);
      setSavedCVs((prev) => prev.map((c) => ({ ...c, is_default: c.id === cvId })));
      toast.success("Default CV updated");
    } catch {
      toast.error("Failed to update default");
    } finally {
      setSettingDefaultId(null);
    }
  }

  function addExperience() {
    setCV((p) => ({ ...p, experience: [...p.experience, { id: uuidv4(), company: "", title: "", startDate: "", current: false, bullets: [""] }] }));
  }
  function addEducation() {
    setCV((p) => ({ ...p, education: [...p.education, { id: uuidv4(), institution: "", degree: "", startDate: "", current: false }] }));
  }

  const isParsing = uploadState === "uploading" || uploadState === "parsing";

  // ── LIST VIEW ─────────────────────────────────────────────────
  if (view === "list") {
    return (
      <div className="space-y-8 max-w-3xl">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--text)]">My CV</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">Upload once, reuse everywhere. Keep multiple versions for different roles.</p>
        </div>

        {/* Upload zone */}
        <div
          {...getRootProps()}
          className={cn(
            "relative border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200",
            isDragActive ? "border-accent bg-accent/5 scale-[0.995]" : "border-[var(--border)] hover:border-accent/50 hover:bg-[var(--surface)]",
            isParsing && "cursor-not-allowed opacity-70"
          )}
        >
          <input {...getInputProps()} />
          <div className="flex flex-col items-center gap-2">
            {isParsing
              ? <Loader2 size={24} className="text-accent animate-spin" />
              : <Upload size={24} className="text-[var(--text-subtle)]" />
            }
            <div>
              <p className="font-medium text-[var(--text)] text-sm">
                {isParsing
                  ? (uploadState === "uploading" ? "Uploading…" : "Parsing with AI…")
                  : "Upload a CV to create a new profile"}
              </p>
              <p className="text-xs text-[var(--text-subtle)] mt-0.5">PDF or Word · Max 10 MB · AI will extract all fields</p>
            </div>
          </div>
        </div>

        {uploadState === "error" && (
          <div className="flex items-center gap-2.5 p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 text-sm">
            <AlertCircle size={16} className="shrink-0" />
            Failed to parse. Try a text-based PDF or Word file.
          </div>
        )}

        {/* CVs table */}
        {loadingList ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 size={20} className="animate-spin text-accent" />
          </div>
        ) : savedCVs.length === 0 ? (
          <div className="text-center py-12 space-y-2">
            <FileText size={28} className="text-[var(--text-subtle)] mx-auto" />
            <p className="text-sm text-[var(--text-muted)]">No CVs saved yet. Upload one above to get started.</p>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display font-semibold text-[var(--text)]">Your CVs</h2>
              <button
                onClick={() => {
                  setActiveCV(null);
                  setCV(EMPTY_CV);
                  setCvName("My CV");
                  setPhotoPreview(null);
                  setPhotoFile(null);
                  setView("edit");
                }}
                className="btn-primary py-1.5 px-3 text-sm gap-1.5"
              >
                <Plus size={14} /> Create CV
              </button>
            </div>
            <div className="rounded-2xl border border-[var(--border)] overflow-hidden">
              {/* Header */}
              <div className="hidden sm:grid grid-cols-[minmax(0,1fr)_160px_108px] gap-4 px-5 py-3 bg-[var(--surface)] text-xs font-medium text-[var(--text-subtle)] border-b border-[var(--border)]">
                <span>Name</span>
                <span>Date Created</span>
                <span>Actions</span>
              </div>
              {/* Rows */}
              <div className="divide-y divide-[var(--border)]">
                {savedCVs.map((userCV) => (
                  <div
                    key={userCV.id}
                    className="sm:grid sm:grid-cols-[minmax(0,1fr)_160px_108px] gap-4 items-center px-5 py-3.5 hover:bg-[var(--surface)] transition-colors"
                  >
                    {/* Name */}
                    <div
                      className="flex items-center gap-2 cursor-pointer group/name min-w-0"
                      onClick={() => startEdit(userCV)}
                    >
                      <span className="text-sm font-medium text-[var(--text)] group-hover/name:text-accent transition-colors truncate">
                        {userCV.name ?? "My CV"}
                      </span>
                      {userCV.is_default && (
                        <span className="text-xs font-medium text-accent bg-accent/10 px-2 py-0.5 rounded-full shrink-0">Default</span>
                      )}
                    </div>
                    {/* Date */}
                    <div className="text-sm text-[var(--text-muted)] mt-1 sm:mt-0">
                      {format(new Date(userCV.created_at), "d MMM yyyy")}
                    </div>
                    {/* Actions — always 3 slots so columns stay aligned */}
                    <div className="flex items-center gap-1 mt-2 sm:mt-0">
                      <button
                        onClick={() => !userCV.is_default && setDefault(userCV.id)}
                        disabled={userCV.is_default || settingDefaultId === userCV.id}
                        className={cn(
                          "w-8 h-8 rounded-lg flex items-center justify-center transition-colors",
                          userCV.is_default
                            ? "text-amber-500 cursor-default"
                            : "text-[var(--text-subtle)] hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20"
                        )}
                        title={userCV.is_default ? "Default CV" : "Set as default"}
                      >
                        {settingDefaultId === userCV.id
                          ? <Loader2 size={13} className="animate-spin" />
                          : <Star size={13} fill={userCV.is_default ? "currentColor" : "none"} />
                        }
                      </button>
                      <button
                        onClick={() => startEdit(userCV)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-subtle)] hover:text-accent hover:bg-accent/10 transition-colors"
                        title="Edit"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        onClick={() => deleteCV(userCV)}
                        disabled={deletingId === userCV.id}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-subtle)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                        title="Delete"
                      >
                        {deletingId === userCV.id ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ── EDIT VIEW ─────────────────────────────────────────────────
  return (
    <motion.div
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      className="space-y-8 max-w-3xl"
    >
      {/* Back + header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setView("list")}
          className="w-8 h-8 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors shrink-0"
        >
          <ArrowLeft size={16} />
        </button>
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--text)]">
            {activeCV ? "Edit CV" : "New CV"}
          </h1>
          <p className="text-xs text-[var(--text-subtle)] mt-0.5">
            {activeCV ? `Editing: ${activeCV.name}` : "Not saved yet"}
          </p>
        </div>
      </div>

      {/* CV Name row */}
      <div className="flex items-center gap-3 p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
        <Pencil size={14} className="text-[var(--text-subtle)] shrink-0" />
        <div className="flex-1">
          <label className="text-xs text-[var(--text-muted)] font-medium block mb-1">CV Name</label>
          <input className="input-base py-1.5" value={cvName} onChange={(e) => setCvName(e.target.value)} placeholder="e.g. Design CV, Main CV…" />
        </div>
        {activeCV?.is_default ? (
          <span className="text-xs font-medium text-accent bg-accent/10 px-2.5 py-1 rounded-full shrink-0">Default</span>
        ) : activeCV ? (
          <button onClick={() => setDefault(activeCV.id)} className="text-xs text-[var(--text-muted)] hover:text-accent flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors">
            <Star size={13} /> Set default
          </button>
        ) : null}
      </div>

      {/* Contact */}
      <section>
        <h2 className="font-display font-semibold text-[var(--text)] mb-4">Contact Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Photo */}
          <div className="sm:col-span-2">
            <label className="label">Profile Photo</label>
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full overflow-hidden bg-[var(--surface-2)] border border-[var(--border)] flex items-center justify-center shrink-0">
                {photoPreview ? <img src={photoPreview} alt="Profile" className="w-full h-full object-cover" /> : <User size={22} className="text-[var(--text-subtle)]" />}
              </div>
              <div className="flex items-center gap-2">
                <label className="btn-secondary cursor-pointer text-xs py-2 px-3">
                  <Camera size={13} />
                  {photoPreview ? "Change" : "Upload photo"}
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handlePhotoChange} />
                </label>
                {photoPreview && (
                  <button type="button" onClick={() => { setPhotoPreview(null); setPhotoFile(null); }} className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-subtle)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors" title="Remove photo">
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>
          {[
            { key: "name", label: "Full Name", placeholder: "Jane Smith" },
            { key: "email", label: "Email", placeholder: "jane@example.com" },
            { key: "phone", label: "Phone", placeholder: "+44 7911 123456" },
            { key: "location", label: "Location", placeholder: "London, UK" },
            { key: "linkedin", label: "LinkedIn URL", placeholder: "linkedin.com/in/jane" },
            { key: "github", label: "GitHub URL", placeholder: "github.com/jane" },
            { key: "website", label: "Portfolio URL", placeholder: "yoursite.com" },
          ].map((f) => (
            <div key={f.key}>
              <label className="label">{f.label}</label>
              <input
                className="input-base"
                value={(cv.contact as Record<string, string>)[f.key] ?? ""}
                onChange={(e) => setCV((p) => ({ ...p, contact: { ...p.contact, [f.key]: e.target.value } }))}
                placeholder={f.placeholder}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Summary */}
      <section>
        <h2 className="font-display font-semibold text-[var(--text)] mb-4">Professional Summary</h2>
        <textarea className="input-base h-28 resize-none" value={cv.summary ?? ""} onChange={(e) => setCV((p) => ({ ...p, summary: e.target.value }))} placeholder="A brief summary of your professional background and key strengths…" />
      </section>

      {/* Experience */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-semibold text-[var(--text)]">Work Experience</h2>
          <button type="button" onClick={addExperience} className="btn-secondary text-xs px-3 py-2"><Plus size={13} /> Add position</button>
        </div>
        <div className="space-y-3">
          {cv.experience.map((exp) => (
            <ExperienceCard key={exp.id} exp={exp}
              onUpdate={(u) => setCV((p) => ({ ...p, experience: p.experience.map((e) => e.id === u.id ? u : e) }))}
              onRemove={() => setCV((p) => ({ ...p, experience: p.experience.filter((e) => e.id !== exp.id) }))}
            />
          ))}
          {cv.experience.length === 0 && <p className="text-sm text-[var(--text-subtle)] text-center py-6 border border-dashed border-[var(--border)] rounded-xl">No experience added yet</p>}
        </div>
      </section>

      {/* Education */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-semibold text-[var(--text)]">Education</h2>
          <button type="button" onClick={addEducation} className="btn-secondary text-xs px-3 py-2"><Plus size={13} /> Add education</button>
        </div>
        <div className="space-y-3">
          {cv.education.map((edu) => (
            <EducationCard key={edu.id} edu={edu}
              onUpdate={(u) => setCV((p) => ({ ...p, education: p.education.map((e) => e.id === u.id ? u : e) }))}
              onRemove={() => setCV((p) => ({ ...p, education: p.education.filter((e) => e.id !== edu.id) }))}
            />
          ))}
          {cv.education.length === 0 && <p className="text-sm text-[var(--text-subtle)] text-center py-6 border border-dashed border-[var(--border)] rounded-xl">No education added yet</p>}
        </div>
      </section>

      {/* Skills */}
      <section>
        <h2 className="font-display font-semibold text-[var(--text)] mb-4">Skills</h2>
        <div className="space-y-4">
          <div>
            <label className="label">Technical Skills</label>
            <TagInput tags={cv.skills.technical} onChange={(t) => setCV((p) => ({ ...p, skills: { ...p.skills, technical: t } }))} placeholder="Type a skill and press Enter…" />
            <p className="text-xs text-[var(--text-subtle)] mt-1.5">e.g. React, Python, Figma</p>
          </div>
          <div>
            <label className="label">Soft Skills</label>
            <TagInput tags={cv.skills.soft ?? []} onChange={(t) => setCV((p) => ({ ...p, skills: { ...p.skills, soft: t } }))} placeholder="Type a skill and press Enter…" />
            <p className="text-xs text-[var(--text-subtle)] mt-1.5">e.g. Leadership, Communication</p>
          </div>
        </div>
      </section>

      {/* Interests */}
      <section>
        <h2 className="font-display font-semibold text-[var(--text)] mb-4">Interests</h2>
        <textarea
          className="input-base h-24 resize-none"
          value={cv.interests ?? ""}
          onChange={(e) => setCV((p) => ({ ...p, interests: e.target.value }))}
          placeholder="e.g. Hiking, photography, open-source contributions, chess…"
        />
        <p className="text-xs text-[var(--text-subtle)] mt-1.5">Optional — helps personalise your CV and gives interviewers conversation starters.</p>
      </section>

      {/* Save / Cancel */}
      <div className="flex items-center justify-between pt-4 border-t border-[var(--border)]">
        <button onClick={() => setView("list")} className="btn-secondary">
          <ArrowLeft size={14} /> Back to list
        </button>
        <button onClick={saveCV} disabled={saving} className="btn-primary px-6">
          {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
          {saving ? "Saving…" : activeCV ? "Update CV" : "Save as New CV"}
        </button>
      </div>
    </motion.div>
  );
}
