"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  Search,
  Download,
  Trash2,
  ExternalLink,
  Calendar,
  FileText,
  Loader2,
  X,
  ChevronDown,
  Wand2,
  Pencil,
  Eye,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { GeneratedCV, TemplateId, UserCV } from "@/types";
import Link from "next/link";

const TEMPLATE_LABELS: Partial<Record<TemplateId, string>> = {
  hello: "Hello", creative: "Creative", editorial: "Editorial",
  structured: "Structured", bold: "Bold",
  classic: "Classic", modern: "Modern", minimal: "Minimal",
};

const TEMPLATE_COLORS: Partial<Record<TemplateId, string>> = {
  hello: "bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400",
  creative: "bg-lime-100 dark:bg-lime-900/30 text-lime-700 dark:text-lime-400",
  editorial: "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400",
  structured: "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400",
  bold: "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300",
  classic: "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400",
  modern: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400",
  minimal: "bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400",
};

const ALL_TEMPLATES: TemplateId[] = ["hello", "creative", "editorial", "structured", "bold"];

type CVGroup = {
  key: string;
  company_name: string | null;
  job_title: string | null;
  job_url: string | null;
  cvs: GeneratedCV[]; // one per template (latest wins), sorted newest first
  latest: GeneratedCV;
};

export default function CVListPage() {
  const [cvs, setCvs] = useState<GeneratedCV[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null); // group key
  const [signedUrls, setSignedUrls] = useState<Record<string, string>>({});
  const [showFilters, setShowFilters] = useState(false);
  const [regenPickerOpen, setRegenPickerOpen] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState<string | null>(null);
  const [editingGroupKey, setEditingGroupKey] = useState<string | null>(null);
  const [editingCompanyValue, setEditingCompanyValue] = useState("");
  const [editingPositionKey, setEditingPositionKey] = useState<string | null>(null);
  const [editingPositionValue, setEditingPositionValue] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string>("");
  const [refreshing, setRefreshing] = useState<string | null>(null);
  const [refreshPickerOpen, setRefreshPickerOpen] = useState<string | null>(null);
  const [userCvs, setUserCvs] = useState<UserCV[]>([]);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const supabase = createClient();

  const LANGUAGE_FLAGS: Record<string, string> = { en: "🇬🇧", pl: "🇵🇱", es: "🇪🇸" };
  function langFlag(lang: string | null) { return LANGUAGE_FLAGS[lang ?? "en"] ?? "🇬🇧"; }

  function toggleGroup(key: string) {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  }

  function ensureExpanded(key: string) {
    setExpandedGroups((prev) => {
      if (prev.has(key)) return prev;
      const next = new Set(prev);
      next.add(key);
      return next;
    });
  }

  function closeAllPickers() {
    setRegenPickerOpen(null);
    setRefreshPickerOpen(null);
  }

  async function load() {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const [{ data: genData, error }, { data: userCvData }] = await Promise.all([
        supabase.from("generated_cvs").select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
        supabase.from("user_cvs").select("id, name, is_default").eq("user_id", user.id).order("is_default", { ascending: false }).order("created_at", { ascending: false }),
      ]);
      if (error) throw error;
      const genList = genData ?? [];
      setCvs(genList);
      setUserCvs((userCvData as UserCV[]) ?? []);
      // Auto-expand newest group
      if (genList.length > 0) {
        const newest = genList.reduce((a, b) =>
          new Date(a.created_at) > new Date(b.created_at) ? a : b
        );
        const key = `${(newest.company_name ?? "").toLowerCase().trim()}|||${(newest.job_title ?? "").toLowerCase().trim()}`;
        setExpandedGroups(new Set([key]));
      }
    } catch {
      toast.error("Failed to load CV library");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  async function getSignedUrl(cv: GeneratedCV): Promise<string | null> {
    if (signedUrls[cv.id]) return signedUrls[cv.id];
    if (!cv.pdf_storage_path) return null;
    const { data } = await supabase.storage
      .from("generated-cvs")
      .createSignedUrl(cv.pdf_storage_path, 3600);
    if (data?.signedUrl) {
      setSignedUrls((prev) => ({ ...prev, [cv.id]: data.signedUrl }));
      return data.signedUrl;
    }
    return null;
  }

  async function handleDownload(cv: GeneratedCV) {
    const url = await getSignedUrl(cv);
    if (!url) { toast.error("Download URL expired. Please refresh."); return; }
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = `CV_${cv.company_name ?? "tailored"}_${cv.job_title ?? "role"}.pdf`.replace(/\s+/g, "_");
      a.click();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
    } catch {
      toast.error("Download failed. Please try again.");
    }
  }

  async function handlePreview(cv: GeneratedCV) {
    const url = await getSignedUrl(cv);
    if (!url) { toast.error("Preview URL expired. Please refresh."); return; }
    const title = [cv.job_title, cv.company_name, TEMPLATE_LABELS[cv.template_id]]
      .filter(Boolean).join(" — ");
    setPreviewTitle(title || "CV Preview");
    setPreviewUrl(url);
  }

  async function handleDeleteSingleCV(cv: GeneratedCV) {
    const label = TEMPLATE_LABELS[cv.template_id] ?? cv.template_id;
    if (!confirm(`Delete the ${label} template? This cannot be undone.`)) return;
    try {
      if (cv.pdf_storage_path) {
        await supabase.storage.from("generated-cvs").remove([cv.pdf_storage_path]);
      }
      const { error } = await supabase.from("generated_cvs").delete().eq("id", cv.id);
      if (error) throw error;
      setCvs((prev) => prev.filter(c => c.id !== cv.id));
      toast.success(`Deleted ${label} template`);
    } catch {
      toast.error("Failed to delete");
    }
  }

  async function handleDeleteGroup(group: CVGroup) {
    const count = group.cvs.length;
    if (!confirm(`Delete ${count} CV${count > 1 ? "s" : ""} for "${group.company_name ?? "this position"}"? This cannot be undone.`)) return;
    setDeleting(group.key);
    try {
      const storagePaths = group.cvs.map(c => c.pdf_storage_path).filter(Boolean) as string[];
      if (storagePaths.length > 0) {
        await supabase.storage.from("generated-cvs").remove(storagePaths);
      }
      const ids = group.cvs.map(c => c.id);
      const { error } = await supabase.from("generated_cvs").delete().in("id", ids);
      if (error) throw error;
      setCvs((prev) => prev.filter(c => !ids.includes(c.id)));
      toast.success(`Deleted ${count} CV${count > 1 ? "s" : ""}`);
    } catch {
      toast.error("Failed to delete");
    } finally {
      setDeleting(null);
    }
  }

  async function saveGroupCompanyName(group: CVGroup, currentValue: string) {
    const name = currentValue.trim();
    setEditingGroupKey(null);
    if (name === (group.company_name ?? "")) return;
    try {
      const ids = group.cvs.map(c => c.id);
      const { error } = await supabase
        .from("generated_cvs")
        .update({ company_name: name || null })
        .in("id", ids);
      if (error) throw error;
      setCvs((prev) => prev.map(c => ids.includes(c.id) ? { ...c, company_name: name || null } : c));
      toast.success("Company updated");
    } catch {
      toast.error("Failed to save company name");
      console.error("[saveGroupCompanyName]");
    }
  }

  async function saveGroupJobTitle(group: CVGroup, currentValue: string) {
    const title = currentValue.trim();
    setEditingPositionKey(null);
    if (title === (group.job_title ?? "")) return;
    try {
      const ids = group.cvs.map(c => c.id);
      const { error } = await supabase
        .from("generated_cvs")
        .update({ job_title: title || null })
        .in("id", ids);
      if (error) throw error;
      setCvs((prev) => prev.map(c => ids.includes(c.id) ? { ...c, job_title: title || null } : c));
      toast.success("Position updated");
    } catch {
      toast.error("Failed to save position");
    }
  }

  async function handleRegenerate(group: CVGroup, newTemplateId: TemplateId) {
    setRegenerating(group.key);
    setRegenPickerOpen(null);
    try {
      const res = await fetch("/api/render-cv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cvId: group.latest.id, templateId: newTemplateId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCvs((prev) => [data.generatedCV, ...prev]);
      toast.success(`Generated ${TEMPLATE_LABELS[newTemplateId]} version!`, {
        action: data.pdfUrl
          ? { label: "Download", onClick: () => handleDownload(data.generatedCV) }
          : undefined,
      });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Regeneration failed");
    } finally {
      setRegenerating(null);
    }
  }

  async function handleRefresh(group: CVGroup, userCvId: string) {
    setRefreshing(group.key);
    setRefreshPickerOpen(null);
    try {
      const res = await fetch("/api/refresh-cvs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupCvIds: group.cvs.map((c) => c.id),
          userCvId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const newCvs = data.results
        .map((r: { generatedCV: GeneratedCV }) => r.generatedCV)
        .filter(Boolean) as GeneratedCV[];
      setCvs((prev) => [...newCvs, ...prev]);
      toast.success(`Refreshed ${newCvs.length} template${newCvs.length > 1 ? "s" : ""}!`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Refresh failed");
    } finally {
      setRefreshing(null);
    }
  }

  // Filter
  const filtered = useMemo(() => {
    return cvs.filter((cv) => {
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        cv.company_name?.toLowerCase().includes(q) ||
        cv.job_title?.toLowerCase().includes(q);
      const date = new Date(cv.created_at);
      const matchesFrom = !dateFrom || date >= new Date(dateFrom);
      const matchesTo = !dateTo || date <= new Date(dateTo + "T23:59:59");
      return matchesSearch && matchesFrom && matchesTo;
    });
  }, [cvs, search, dateFrom, dateTo]);

  // Group by company + role, deduplicate templates (keep latest per template)
  const grouped = useMemo((): CVGroup[] => {
    const groupMap = new Map<string, GeneratedCV[]>();
    for (const cv of filtered) {
      const key = `${(cv.company_name ?? "").toLowerCase().trim()}|||${(cv.job_title ?? "").toLowerCase().trim()}`;
      if (!groupMap.has(key)) groupMap.set(key, []);
      groupMap.get(key)!.push(cv);
    }
    return Array.from(groupMap.values())
      .map((cvList) => {
        const sorted = [...cvList].sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        const byTemplate = new Map<string, GeneratedCV>();
        for (const cv of sorted) {
          if (!byTemplate.has(cv.template_id)) byTemplate.set(cv.template_id, cv);
        }
        const deduped = Array.from(byTemplate.values()).sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        return {
          key: `${(deduped[0].company_name ?? "").toLowerCase().trim()}|||${(deduped[0].job_title ?? "").toLowerCase().trim()}`,
          company_name: deduped[0].company_name,
          job_title: deduped[0].job_title,
          job_url: deduped[0].job_url,
          cvs: deduped,
          latest: deduped[0],
        };
      })
      .sort(
        (a, b) =>
          new Date(b.latest.created_at).getTime() - new Date(a.latest.created_at).getTime()
      );
  }, [filtered]);

  const hasFilters = search || dateFrom || dateTo;

  return (
    <>
      {/* PDF Preview Modal */}
      <AnimatePresence>
        {previewUrl && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex flex-col bg-black/80 backdrop-blur-sm"
            onClick={() => setPreviewUrl(null)}
          >
            <div
              className="flex items-center justify-between px-5 py-3 bg-[var(--bg)] border-b border-[var(--border)] shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="text-sm font-medium text-[var(--text)] truncate">{previewTitle}</p>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={async () => {
                    const cv = cvs.find((c) => signedUrls[c.id] === previewUrl);
                    if (cv) await handleDownload(cv);
                  }}
                  className="btn-secondary text-xs py-1.5 px-3"
                >
                  <Download size={13} /> Download
                </button>
                <button
                  onClick={() => setPreviewUrl(null)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-hidden" onClick={(e) => e.stopPropagation()}>
              <iframe src={previewUrl} className="w-full h-full" title="CV Preview" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--text)]">CV Library</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">All your generated CVs, ready to download.</p>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by company or job title…"
              className="input-base pl-9"
            />
            {search && (
              <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] hover:text-[var(--text)]">
                <X size={13} />
              </button>
            )}
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={cn("btn-secondary gap-1.5", showFilters && "border-accent text-accent")}
          >
            <Calendar size={14} />
            Date filter
            <ChevronDown size={13} className={cn("transition-transform", showFilters && "rotate-180")} />
          </button>
          {hasFilters && (
            <button
              onClick={() => { setSearch(""); setDateFrom(""); setDateTo(""); }}
              className="text-xs text-accent hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Date filters */}
        <AnimatePresence>
          {showFilters && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="flex items-center gap-3 flex-wrap p-4 bg-[var(--surface)] rounded-xl border border-[var(--border)]">
                <div className="flex items-center gap-2">
                  <label className="text-xs text-[var(--text-muted)] whitespace-nowrap">From</label>
                  <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="input-base w-auto" />
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-[var(--text-muted)] whitespace-nowrap">To</label>
                  <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="input-base w-auto" />
                </div>
                {(dateFrom || dateTo) && (
                  <button onClick={() => { setDateFrom(""); setDateTo(""); }} className="text-xs text-accent hover:underline">
                    Clear dates
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Table */}
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={22} className="animate-spin text-accent" />
          </div>
        ) : grouped.length === 0 ? (
          <div className="text-center py-16 space-y-3">
            <FileText size={32} className="text-[var(--text-subtle)] mx-auto" />
            <p className="text-sm text-[var(--text-muted)]">
              {cvs.length === 0 ? "No CVs generated yet." : "No CVs match your filters."}
            </p>
            {cvs.length === 0 && (
              <Link href="/generate" className="btn-primary inline-flex mt-2">
                Generate your first CV
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <AnimatePresence mode="popLayout">
              {grouped.map((group, i) => {
                const existingTemplates = new Set(group.cvs.map((c) => c.template_id));
                const missingTemplates = ALL_TEMPLATES.filter((t) => !existingTemplates.has(t));
                const canRegen = missingTemplates.length > 0;
                const isExpanded = expandedGroups.has(group.key);

                return (
                  <motion.div
                    key={group.key}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ delay: i * 0.03 }}
                    className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
                  >
                    {/* ── Collapsed header row ── */}
                    <div
                      className="flex items-center gap-3 px-4 py-3.5 cursor-pointer hover:bg-[var(--surface-2)] transition-colors select-none"
                      onClick={() => toggleGroup(group.key)}
                    >
                      {/* Chevron */}
                      <ChevronDown
                        size={15}
                        className={cn(
                          "text-[var(--text-subtle)] shrink-0 transition-transform duration-200",
                          isExpanded && "rotate-180"
                        )}
                      />

                      {/* Company & Role */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          {editingGroupKey === group.key ? (
                            <input
                              autoFocus
                              className="input-base py-0.5 text-sm"
                              value={editingCompanyValue}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => setEditingCompanyValue(e.target.value)}
                              onBlur={(e) => saveGroupCompanyName(group, e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") saveGroupCompanyName(group, editingCompanyValue);
                                if (e.key === "Escape") setEditingGroupKey(null);
                              }}
                            />
                          ) : (
                            <span
                              className="text-sm font-semibold text-[var(--text)] truncate cursor-text hover:text-accent flex items-center gap-1"
                              title="Click to edit"
                              onClick={(e) => { e.stopPropagation(); setEditingPositionKey(null); setEditingGroupKey(group.key); setEditingCompanyValue(group.company_name ?? ""); }}
                            >
                              {group.company_name ?? <span className="italic text-[var(--text-subtle)] font-normal">Unknown company</span>}
                              <Pencil size={10} className="opacity-30 shrink-0" />
                            </span>
                          )}
                          {editingPositionKey === group.key ? (
                            <input
                              autoFocus
                              className="input-base py-0.5 text-xs"
                              value={editingPositionValue}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => setEditingPositionValue(e.target.value)}
                              onBlur={(e) => saveGroupJobTitle(group, e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") saveGroupJobTitle(group, editingPositionValue);
                                if (e.key === "Escape") setEditingPositionKey(null);
                              }}
                            />
                          ) : (
                            <span
                              className="text-xs text-[var(--text-muted)] truncate cursor-text hover:text-accent flex items-center gap-1"
                              title="Click to edit position"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingGroupKey(null);
                                setEditingPositionKey(group.key);
                                setEditingPositionValue(group.job_title ?? "");
                              }}
                            >
                              — {group.job_title ?? <span className="italic text-[var(--text-subtle)]">Unknown position</span>}
                              <Pencil size={9} className="opacity-30 shrink-0" />
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Job Offer link — left of Templates */}
                      {group.job_url ? (
                        <a
                          href={group.job_url}
                          target="_blank"
                          rel="noopener"
                          onClick={(e) => e.stopPropagation()}
                          className="hidden sm:flex items-center gap-1 text-xs text-accent hover:underline shrink-0"
                        >
                          <ExternalLink size={11} />
                          Job Offer
                        </a>
                      ) : (
                        <span className="hidden sm:block text-xs text-[var(--text-subtle)] shrink-0 opacity-0 select-none">Job Offer</span>
                      )}

                      {/* Templates count */}
                      <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                        <span className="text-xs text-[var(--text-muted)]">Templates:</span>
                        <span className="text-xs font-semibold text-[var(--text)] tabular-nums">{group.cvs.length}</span>
                      </div>

                      {/* Date — fixed width so sub-rows can align */}
                      <span className="text-xs text-[var(--text-subtle)] shrink-0 hidden sm:block w-24 text-right">
                        {format(new Date(group.latest.created_at), "d MMM yyyy")}
                      </span>

                      {/* Group-level quick actions */}
                      <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                        {/* Refresh */}
                        <button
                          onClick={() => {
                            ensureExpanded(group.key);
                            if (userCvs.length <= 1) {
                              handleRefresh(group, userCvs[0]?.id ?? "");
                            } else {
                              const isOpen = refreshPickerOpen === group.key;
                              closeAllPickers();
                              if (!isOpen) setRefreshPickerOpen(group.key);
                            }
                          }}
                          disabled={refreshing === group.key || userCvs.length === 0}
                          className={cn("w-7 h-7 rounded-lg flex items-center justify-center transition-all", refreshPickerOpen === group.key ? "text-accent bg-accent/10" : "text-[var(--text-muted)] hover:text-accent hover:bg-accent/10")}
                          title="Refresh with updated CV"
                        >
                          {refreshing === group.key ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                        </button>

                        {/* Generate new template */}
                        <button
                          onClick={() => {
                            if (!canRegen) return;
                            ensureExpanded(group.key);
                            const isOpen = regenPickerOpen === group.key;
                            closeAllPickers();
                            if (!isOpen) setRegenPickerOpen(group.key);
                          }}
                          disabled={!canRegen || regenerating === group.key}
                          className={cn("w-7 h-7 rounded-lg flex items-center justify-center transition-all", !canRegen ? "text-[var(--text-subtle)] opacity-25 cursor-not-allowed" : regenPickerOpen === group.key ? "text-accent bg-accent/10" : "text-[var(--text-muted)] hover:text-accent hover:bg-accent/10")}
                          title={canRegen ? "Generate another template" : "All templates generated"}
                        >
                          {regenerating === group.key ? <Loader2 size={13} className="animate-spin" /> : <Wand2 size={13} />}
                        </button>

                        {/* Delete group */}
                        <button
                          onClick={() => { ensureExpanded(group.key); handleDeleteGroup(group); }}
                          disabled={deleting === group.key}
                          className="w-7 h-7 rounded-lg flex items-center justify-center transition-all text-[var(--text-muted)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 disabled:opacity-50"
                          title="Delete all versions"
                        >
                          {deleting === group.key ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                        </button>
                      </div>
                    </div>

                    {/* ── Expanded: per-CV sub-rows ── */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden"
                        >
                          <div className="border-t border-[var(--border)] divide-y divide-[var(--border)]">
                            {group.cvs.map((cv) => (
                              <div key={cv.id} className="flex items-center gap-3 px-4 py-2.5 bg-[var(--bg)] hover:bg-[var(--surface-2)] transition-colors">
                                {/* Template badge + language flag */}
                                <div className="flex items-center gap-2 flex-1 min-w-0">
                                  <div className={cn("flex items-center text-xs font-medium rounded-full overflow-hidden shrink-0", TEMPLATE_COLORS[cv.template_id])}>
                                    <span className="pl-2.5 pr-2 py-0.5">{TEMPLATE_LABELS[cv.template_id]}</span>
                                  </div>
                                  <span className="text-sm leading-none shrink-0" title={cv.language ?? "en"}>
                                    {langFlag(cv.language)}
                                  </span>
                                </div>

                                {/* Date — fixed width matching main row */}
                                <span className="text-xs text-[var(--text-subtle)] shrink-0 hidden sm:block w-24 text-right">
                                  {format(new Date(cv.created_at), "d MMM yyyy")}
                                </span>

                                {/* Per-item actions — same width as main row actions */}
                                <div className="flex items-center gap-0.5 shrink-0">
                                  <button
                                    onClick={() => handlePreview(cv)}
                                    className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-accent hover:bg-accent/10 transition-all"
                                    title="Preview"
                                  >
                                    <Eye size={13} />
                                  </button>
                                  <button
                                    onClick={() => handleDownload(cv)}
                                    className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-accent hover:bg-accent/10 transition-all"
                                    title="Download"
                                  >
                                    <Download size={13} />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteSingleCV(cv)}
                                    className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all"
                                    title="Delete this version"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>

                          {/* Pickers (generate, refresh, etc.) inside expanded area */}
                          <AnimatePresence>
                            {regenPickerOpen === group.key && (
                              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden border-t border-[var(--border)]">
                                <div className="px-5 py-3 bg-accent/5 flex items-center gap-2 flex-wrap">
                                  <span className="text-xs text-[var(--text-muted)] font-medium">Generate as:</span>
                                  {missingTemplates.map((t) => (
                                    <button key={t} onClick={() => handleRegenerate(group, t)} className={cn("text-xs font-medium px-3 py-1.5 rounded-lg transition-all hover:opacity-80", TEMPLATE_COLORS[t])}>{TEMPLATE_LABELS[t]}</button>
                                  ))}
                                  <button onClick={() => setRegenPickerOpen(null)} className="text-xs text-[var(--text-subtle)] hover:text-[var(--text)] ml-auto">Cancel</button>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>

                          <AnimatePresence>
                            {refreshPickerOpen === group.key && (
                              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden border-t border-[var(--border)]">
                                <div className="px-5 py-3 bg-[var(--surface)] flex items-center gap-2 flex-wrap">
                                  <span className="text-xs text-[var(--text-muted)] font-medium">Refresh using:</span>
                                  {userCvs.map((c) => (
                                    <button key={c.id} onClick={() => handleRefresh(group, c.id)} className="text-xs font-medium px-3 py-1.5 rounded-lg border border-[var(--border)] text-[var(--text-muted)] transition-all hover:border-accent hover:text-accent hover:bg-accent/5">
                                      {c.name}{c.is_default && <span className="ml-1 opacity-50">(default)</span>}
                                    </button>
                                  ))}
                                  <button onClick={() => setRefreshPickerOpen(null)} className="text-xs text-[var(--text-subtle)] hover:text-[var(--text)] ml-auto">Cancel</button>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </>
  );
}
