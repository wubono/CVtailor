"use client";

import { useEffect, useState, type ElementType } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  FileText,
  Wand2,
  LayoutList,
  ArrowRight,
  CheckCircle2,
  Upload,
  Link2,
  Sparkles,
  Clock,
  Timer,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { User } from "@supabase/supabase-js";

interface Stats {
  generatedCount: number;
  wordsTransformed: number;
  templatesUsed: number;
  lastGeneratedAt: string | null;
}

const STEPS = [
  {
    num: 1,
    icon: Upload,
    title: "Upload your CV",
    desc: "Parse your existing CV or build one from scratch.",
    href: "/my-cv",
    cta: "Go to My CV",
    color: "bg-blue-500/10 text-blue-500",
  },
  {
    num: 2,
    icon: Link2,
    title: "Add job offer",
    desc: "Add a URL or paste the job description directly.",
    href: "/generate",
    cta: "Go to Generate",
    color: "bg-violet-500/10 text-violet-500",
  },
  {
    num: 3,
    icon: Sparkles,
    title: "Generate new CV",
    desc: "Pick a template, choose a language, and let AI do the rest.",
    href: "/generate",
    cta: "Generate now",
    color: "bg-accent/10 text-accent",
  },
];

function getGamificationMessage(
  lastDate: string | null,
  count: number
): { text: string; emoji: string } | null {
  if (count === 0 || !lastDate) return null;
  const now = new Date();
  const last = new Date(lastDate);
  const days = Math.floor((now.getTime() - last.getTime()) / (1000 * 60 * 60 * 24));
  if (days === 0) return { text: "You tailored a CV today — great work!", emoji: "🔥" };
  if (days === 1) return { text: "You generated a CV yesterday. Keep the momentum!", emoji: "💪" };
  if (days <= 7) return { text: `${days} days since your last CV. Don't stop now!`, emoji: "⚡" };
  if (days <= 30) return { text: "It's been a while since your last generation.", emoji: "👀" };
  return { text: "It's been a long time! Ready to tailor your next CV?", emoji: "🕰️" };
}

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  color,
  delay,
}: {
  label: string;
  value: number | string;
  sub?: string;
  icon: ElementType;
  color: string;
  delay: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
      className="card p-5 flex items-start gap-4"
    >
      <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0", color)}>
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-display font-bold text-[var(--text)] leading-none">{value}</p>
        <p className="text-sm font-medium text-[var(--text)] mt-1">{label}</p>
        {sub && <p className="text-xs text-[var(--text-subtle)] mt-0.5">{sub}</p>}
      </div>
    </motion.div>
  );
}

export default function DashboardPage() {
  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<Stats>({
    generatedCount: 0,
    wordsTransformed: 0,
    templatesUsed: 0,
    lastGeneratedAt: null,
  });
  const [loading, setLoading] = useState(true);
  const [hasCV, setHasCV] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    async function load() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        setUser(user);

        const [{ data: generated }, { data: cvs }] = await Promise.all([
          supabase
            .from("generated_cvs")
            .select("word_count, template_id, created_at")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false }),
          supabase.from("user_cvs").select("id").eq("user_id", user.id),
        ]);

        const genList = generated ?? [];
        const totalWords = genList.reduce((sum, g) => sum + ((g as { word_count?: number }).word_count ?? 0), 0);
        const uniqueTemplates = new Set(genList.map((g) => g.template_id)).size;

        setStats({
          generatedCount: genList.length,
          wordsTransformed: totalWords,
          templatesUsed: uniqueTemplates,
          lastGeneratedAt: genList[0]?.created_at ?? null,
        });
        setHasCV((cvs?.length ?? 0) > 0);
      } catch (err) {
        console.error("[dashboard] load error:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const displayName = user?.user_metadata?.full_name ?? user?.email?.split("@")[0] ?? "there";
  const gamification = getGamificationMessage(stats.lastGeneratedAt, stats.generatedCount);

  const stepsDone = [
    hasCV,
    stats.generatedCount > 0,
    stats.generatedCount > 0,
  ];

  // Estimated total time spent in app: ~3min per CV (generation + review + download)
  const totalAppTime = (() => {
    if (stats.generatedCount === 0) return "—";
    const mins = stats.generatedCount * 3;
    if (mins < 60) return `~${mins}m`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `~${h}h ${m}m` : `~${h}h`;
  })();

  return (
    <div className="space-y-10 max-w-3xl">
      {/* Greeting + gamification */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
        <h1 className="font-display text-2xl font-semibold text-[var(--text)]">
          {loading ? "Welcome back!" : `Welcome back, ${displayName} 👋`}
        </h1>
        <AnimatePresence>
          {!loading && gamification ? (
            <motion.p
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-sm text-[var(--text-muted)] mt-1 flex items-center gap-1.5"
            >
              <span>{gamification.emoji}</span>
              {gamification.text}
            </motion.p>
          ) : (
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Here&apos;s a quick overview of your CV Tailor activity.
            </p>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Stats grid — 3 tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="CVs generated"
          value={loading ? "—" : stats.generatedCount}
          sub="total tailored CVs"
          icon={Wand2}
          color="bg-accent/10 text-accent"
          delay={0.05}
        />
        <StatCard
          label="Avg per generation"
          value="~20s"
          sub="time to tailor one CV"
          icon={Clock}
          color="bg-blue-500/10 text-blue-500"
          delay={0.1}
        />
        <StatCard
          label="Time in app"
          value={loading ? "—" : totalAppTime}
          sub="estimated total session time"
          icon={Timer}
          color="bg-amber-500/10 text-amber-500"
          delay={0.15}
        />
      </div>

      {/* How it works — 3-step illustration */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.2 }}
        className="space-y-4"
      >
        <div>
          <h2 className="font-display text-base font-semibold text-[var(--text)]">How it works</h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">Three steps to your tailored CV</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {STEPS.map((step, i) => {
            const done = stepsDone[i];
            return (
              <div
                key={step.num}
                className={cn(
                  "card p-6 flex flex-col items-center text-center gap-3 relative transition-all",
                  done && "opacity-60"
                )}
              >
                {done && (
                  <div className="absolute top-3 right-3 w-5 h-5 rounded-full bg-accent flex items-center justify-center">
                    <CheckCircle2 size={11} className="text-white" />
                  </div>
                )}
                <span className="text-xs font-bold tabular-nums text-[var(--text-subtle)] tracking-widest self-start">
                  0{step.num}
                </span>
                <div className={cn(
                  "w-16 h-16 rounded-2xl flex items-center justify-center",
                  done ? "bg-accent/10" : step.color
                )}>
                  <step.icon size={28} className={done ? "text-accent" : undefined} />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[var(--text)]">{step.title}</p>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">{step.desc}</p>
                </div>
                {!done && (
                  <Link href={step.href} className="btn-primary text-xs px-4 py-2 gap-1.5 mt-1">
                    {step.cta}
                    <ArrowRight size={11} />
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Quick actions */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.25 }}
        className="grid grid-cols-1 sm:grid-cols-3 gap-3"
      >
        {[
          { href: "/my-cv", icon: FileText, label: "My CV", desc: "Manage your CVs" },
          { href: "/generate", icon: Wand2, label: "Generate", desc: "Tailor to a new job" },
          { href: "/cv-list", icon: LayoutList, label: "CV Library", desc: "Browse all generated CVs" },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="card p-4 flex items-center gap-3 hover:border-accent/40 transition-all group"
          >
            <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center shrink-0 group-hover:bg-accent/15 transition-colors">
              <item.icon size={15} className="text-accent" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[var(--text)]">{item.label}</p>
              <p className="text-xs text-[var(--text-subtle)]">{item.desc}</p>
            </div>
            <ArrowRight size={13} className="ml-auto text-[var(--text-subtle)] opacity-0 group-hover:opacity-100 transition-opacity" />
          </Link>
        ))}
      </motion.div>
    </div>
  );
}
