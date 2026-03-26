"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { signUp } from "@/app/actions/auth";
import { toast } from "sonner";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Zap,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Chrome,
  Loader2,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};

// ── SVG Illustrations ──────────────────────────────────────────

function UploadIllustration() {
  return (
    <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      {/* Document */}
      <rect x="16" y="10" width="38" height="50" rx="5" fill="#e0e7ff" stroke="#6366f1" strokeWidth="2"/>
      {/* Folded corner */}
      <path d="M44 10 L54 20 L44 20 Z" fill="#c7d2fe" stroke="#6366f1" strokeWidth="1.5"/>
      {/* Lines on document */}
      <rect x="22" y="28" width="20" height="3" rx="1.5" fill="#a5b4fc"/>
      <rect x="22" y="34" width="26" height="3" rx="1.5" fill="#a5b4fc"/>
      <rect x="22" y="40" width="16" height="3" rx="1.5" fill="#a5b4fc"/>
      {/* Upload arrow circle */}
      <circle cx="57" cy="57" r="16" fill="#6366f1"/>
      <path d="M57 64 L57 52" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
      <path d="M51.5 57.5 L57 52 L62.5 57.5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function JobLinkIllustration() {
  return (
    <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      {/* Browser window */}
      <rect x="8" y="14" width="64" height="48" rx="7" fill="#ede9fe" stroke="#7c3aed" strokeWidth="2"/>
      {/* Title bar */}
      <rect x="8" y="14" width="64" height="16" rx="7" fill="#7c3aed"/>
      <rect x="8" y="22" width="64" height="8" fill="#7c3aed"/>
      {/* Dots */}
      <circle cx="19" cy="22" r="3" fill="#c4b5fd"/>
      <circle cx="29" cy="22" r="3" fill="#c4b5fd"/>
      <circle cx="39" cy="22" r="3" fill="#c4b5fd"/>
      {/* URL bar */}
      <rect x="46" y="18" width="20" height="8" rx="3" fill="#a78bfa"/>
      {/* Content lines */}
      <rect x="16" y="38" width="32" height="4" rx="2" fill="#c4b5fd"/>
      <rect x="16" y="46" width="48" height="3" rx="1.5" fill="#ddd6fe"/>
      <rect x="16" y="52" width="36" height="3" rx="1.5" fill="#ddd6fe"/>
      {/* Link chain badge */}
      <circle cx="60" cy="56" r="12" fill="#7c3aed"/>
      <path d="M55 56 Q58 52 61 56 Q64 60 67 56" stroke="white" strokeWidth="2" fill="none" strokeLinecap="round"/>
    </svg>
  );
}

function GenerateIllustration() {
  return (
    <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      {/* Document base */}
      <rect x="14" y="12" width="38" height="50" rx="5" fill="#d1fae5" stroke="#059669" strokeWidth="2"/>
      {/* Folded corner */}
      <path d="M42 12 L52 22 L42 22 Z" fill="#a7f3d0" stroke="#059669" strokeWidth="1.5"/>
      {/* Check lines */}
      <rect x="20" y="30" width="22" height="3" rx="1.5" fill="#6ee7b7"/>
      <rect x="20" y="37" width="28" height="3" rx="1.5" fill="#6ee7b7"/>
      <rect x="20" y="44" width="18" height="3" rx="1.5" fill="#6ee7b7"/>
      {/* Sparkle badge */}
      <circle cx="57" cy="57" r="16" fill="#059669"/>
      {/* Wand */}
      <path d="M50 64 L58 50" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
      {/* Sparkles */}
      <path d="M62 48 L63 45 L64 48 L67 49 L64 50 L63 53 L62 50 L59 49 Z" fill="white"/>
      <circle cx="57" cy="60" r="1.5" fill="white"/>
      <circle cx="54" cy="54" r="1" fill="white"/>
    </svg>
  );
}

function OfficeIllustration() {
  return (
    <svg viewBox="0 0 420 280" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto">
      {/* Background */}
      <rect width="420" height="280" rx="16" fill="#f8fafc"/>
      {/* Window */}
      <rect x="30" y="30" width="80" height="100" rx="6" fill="#e0f2fe" stroke="#bae6fd" strokeWidth="1.5"/>
      <line x1="70" y1="30" x2="70" y2="130" stroke="#bae6fd" strokeWidth="1.5"/>
      <line x1="30" y1="80" x2="110" y2="80" stroke="#bae6fd" strokeWidth="1.5"/>
      {/* Sun */}
      <circle cx="60" cy="55" r="12" fill="#fde68a"/>
      {/* Table */}
      <rect x="80" y="180" width="260" height="14" rx="5" fill="#cbd5e1"/>
      <rect x="110" y="194" width="10" height="40" rx="3" fill="#94a3b8"/>
      <rect x="300" y="194" width="10" height="40" rx="3" fill="#94a3b8"/>

      {/* Person 1 — interviewer (left) */}
      {/* Body */}
      <rect x="100" y="130" width="60" height="52" rx="10" fill="#6366f1"/>
      {/* Head */}
      <circle cx="130" cy="112" r="22" fill="#fbbf24"/>
      {/* Hair */}
      <path d="M108 105 Q130 90 152 105 L152 100 Q130 82 108 100 Z" fill="#92400e"/>
      {/* Eyes */}
      <circle cx="122" cy="110" r="3" fill="#1e293b"/>
      <circle cx="138" cy="110" r="3" fill="#1e293b"/>
      {/* Smile */}
      <path d="M122 118 Q130 124 138 118" stroke="#92400e" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
      {/* Tie */}
      <path d="M127 130 L130 145 L133 130 Z" fill="#fbbf24"/>

      {/* Person 2 — candidate (right) */}
      {/* Body */}
      <rect x="260" y="130" width="60" height="52" rx="10" fill="#0891b2"/>
      {/* Head */}
      <circle cx="290" cy="112" r="22" fill="#fed7aa"/>
      {/* Hair */}
      <path d="M268 108 Q290 92 312 108 L312 100 Q290 80 268 100 Z" fill="#1e293b"/>
      {/* Eyes */}
      <circle cx="282" cy="110" r="3" fill="#1e293b"/>
      <circle cx="298" cy="110" r="3" fill="#1e293b"/>
      {/* Smile */}
      <path d="M282 118 Q290 124 298 118" stroke="#7c2d12" strokeWidth="1.5" fill="none" strokeLinecap="round"/>

      {/* Laptop on table */}
      <rect x="175" y="155" width="70" height="46" rx="5" fill="#1e293b"/>
      <rect x="180" y="160" width="60" height="36" rx="3" fill="#4f46e5"/>
      {/* Screen content */}
      <rect x="185" y="165" width="50" height="4" rx="2" fill="#818cf8"/>
      <rect x="185" y="172" width="40" height="3" rx="1.5" fill="#6366f1"/>
      <rect x="185" y="178" width="45" height="3" rx="1.5" fill="#6366f1"/>
      {/* Laptop base */}
      <rect x="168" y="200" width="84" height="6" rx="3" fill="#334155"/>

      {/* CV document floating */}
      <rect x="145" y="90" width="44" height="56" rx="5" fill="white" stroke="#e2e8f0" strokeWidth="1.5"/>
      <rect x="151" y="100" width="32" height="3" rx="1.5" fill="#e2e8f0"/>
      <rect x="151" y="107" width="26" height="3" rx="1.5" fill="#e2e8f0"/>
      <rect x="151" y="114" width="30" height="3" rx="1.5" fill="#e2e8f0"/>
      <rect x="151" y="121" width="22" height="3" rx="1.5" fill="#e2e8f0"/>
      {/* CV check badge */}
      <circle cx="186" cy="95" r="12" fill="#10b981"/>
      <path d="M180 95 L184 99 L192 88" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>

      {/* Speech bubble from right person */}
      <rect x="315" y="88" width="80" height="36" rx="8" fill="#e0f2fe" stroke="#bae6fd" strokeWidth="1.5"/>
      <path d="M315 108 L305 115 L320 108 Z" fill="#e0f2fe" stroke="#bae6fd" strokeWidth="1.5"/>
      <rect x="323" y="97" width="60" height="4" rx="2" fill="#7dd3fc"/>
      <rect x="323" y="105" width="48" height="4" rx="2" fill="#7dd3fc"/>
      <rect x="323" y="113" width="36" height="4" rx="2" fill="#7dd3fc"/>
    </svg>
  );
}

// ── Auth Form ──────────────────────────────────────────────────

function AuthFormInner() {
  const searchParams = useSearchParams();
  const [isSignup, setIsSignup] = useState(searchParams.get("signup") === "true");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [signupDone, setSignupDone] = useState(false);

  const supabase = createClient();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (isSignup) {
        const result = await signUp(email, password, name);
        if (result?.error) throw new Error(result.error);
        setSignupDone(true);
      } else {
        const res = await fetch("/api/auth/sign-in", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error ?? "Sign in failed");
        window.location.replace("/dashboard");
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setGoogleLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin}/auth/callback` },
    });
    if (error) { toast.error(error.message); setGoogleLoading(false); }
  }

  if (signupDone) {
    return (
      <div className="card p-8 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto">
          <CheckCircle2 size={28} className="text-accent" />
        </div>
        <h2 className="font-display text-xl font-semibold text-[var(--text)]">Check your email</h2>
        <p className="text-sm text-[var(--text-muted)]">
          We sent a confirmation link to <strong>{email}</strong>. Click it to activate your account.
        </p>
        <button onClick={() => { setSignupDone(false); setIsSignup(false); }} className="text-sm text-accent hover:underline">
          Back to sign in
        </button>
      </div>
    );
  }

  return (
    <div className="card p-8">
      {/* Tabs */}
      <div className="flex rounded-xl bg-[var(--surface-2)] p-1 mb-6">
        <button
          onClick={() => setIsSignup(false)}
          className={cn(
            "flex-1 text-sm font-medium py-2 rounded-lg transition-all",
            !isSignup ? "bg-[var(--bg)] text-[var(--text)] shadow-sm" : "text-[var(--text-muted)] hover:text-[var(--text)]"
          )}
        >
          Sign in
        </button>
        <button
          onClick={() => setIsSignup(true)}
          className={cn(
            "flex-1 text-sm font-medium py-2 rounded-lg transition-all",
            isSignup ? "bg-[var(--bg)] text-[var(--text)] shadow-sm" : "text-[var(--text-muted)] hover:text-[var(--text)]"
          )}
        >
          Sign up
        </button>
      </div>

      {/* Google */}
      <button onClick={handleGoogle} disabled={googleLoading} className="btn-secondary w-full mb-4">
        {googleLoading ? <Loader2 size={16} className="animate-spin" /> : <Chrome size={16} />}
        Continue with Google
      </button>

      <div className="relative flex items-center gap-3 mb-4">
        <div className="flex-1 border-t border-[var(--border)]" />
        <span className="text-xs text-[var(--text-subtle)]">or</span>
        <div className="flex-1 border-t border-[var(--border)]" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        {isSignup && (
          <div className="relative">
            <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]" />
            <input
              type="text" value={name} onChange={(e) => setName(e.target.value)}
              placeholder="Full name" className="input-base pl-9" required
            />
          </div>
        )}
        <div className="relative">
          <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]" />
          <input
            type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="Email" className="input-base pl-9" required
          />
        </div>
        <div className="relative">
          <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]" />
          <input
            type={showPass ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="Password" className="input-base pl-9 pr-9" minLength={6} required
          />
          <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)] hover:text-[var(--text-muted)]">
            {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
          </button>
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full mt-1">
          {loading && <Loader2 size={14} className="animate-spin" />}
          {isSignup ? "Create account" : "Sign in"}
          {!loading && <ArrowRight size={14} />}
        </button>
      </form>

      {!isSignup && (
        <p className="text-center text-xs text-[var(--text-subtle)] mt-4">
          No account?{" "}
          <button onClick={() => setIsSignup(true)} className="text-accent hover:underline font-medium">
            Sign up free
          </button>
        </p>
      )}
    </div>
  );
}

function AuthForm() {
  return (
    <Suspense fallback={<div className="card p-8 h-64 animate-pulse" />}>
      <AuthFormInner />
    </Suspense>
  );
}

// ── Main Page ──────────────────────────────────────────────────

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] flex flex-col">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--bg)]/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center">
              <Sparkles size={14} className="text-white" />
            </div>
            <span className="font-display font-semibold text-[var(--text)]">CV Tailor</span>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link href="#auth" className="text-sm text-[var(--text-muted)] hover:text-[var(--text)] hidden sm:block transition-colors">
              Sign in
            </Link>
            <Link href="#auth" className="btn-primary text-sm px-4 py-2">
              Get started <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </nav>

      <main className="flex-1">
        {/* Hero — two-column with embedded auth */}
        <section className="max-w-6xl mx-auto px-6 pt-16 pb-20" id="auth">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left: headline */}
            <motion.div variants={stagger} initial="hidden" animate="show" className="flex flex-col">
              <motion.div variants={fadeUp}>
                <span className="inline-flex items-center gap-2 text-xs font-medium text-accent bg-accent/10 rounded-full px-3.5 py-1.5 mb-8">
                  <Zap size={12} /> Powered by Claude AI
                </span>
              </motion.div>

              <motion.h1
                variants={fadeUp}
                className="font-display text-4xl md:text-5xl lg:text-6xl font-semibold text-[var(--text)] tracking-tight leading-[1.1] mb-6"
              >
                A CV tailored to{" "}
                <span className="text-accent">every job</span>{" "}
                you apply for
              </motion.h1>

              <motion.p variants={fadeUp} className="text-lg text-[var(--text-muted)] leading-relaxed mb-8">
                Upload your CV once. Paste a job link. Get a perfectly tailored,
                ATS-optimised PDF in seconds — without changing a single truth.
              </motion.p>

              <motion.div variants={fadeUp} className="flex items-center gap-6 flex-wrap">
                {[
                  "No credit card required",
                  "Free to start",
                  "5 PDF templates",
                ].map((t) => (
                  <span key={t} className="flex items-center gap-1.5 text-sm text-[var(--text-muted)]">
                    <CheckCircle2 size={14} className="text-accent shrink-0" />
                    {t}
                  </span>
                ))}
              </motion.div>
            </motion.div>

            {/* Right: auth form */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
            >
              <AuthForm />
            </motion.div>
          </div>
        </section>

        {/* How it works */}
        <section className="border-t border-[var(--border)] bg-[var(--surface)]">
          <div className="max-w-6xl mx-auto px-6 py-20">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-14"
            >
              <h2 className="font-display text-3xl font-semibold text-[var(--text)] mb-3">
                How it works
              </h2>
              <p className="text-[var(--text-muted)] text-base">
                Three steps. Less than two minutes.
              </p>
            </motion.div>

            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  Illustration: UploadIllustration,
                  step: "01",
                  title: "Upload your CV",
                  desc: "Drop your existing PDF or Word doc. We extract and structure all your experience, skills, and education automatically.",
                  bg: "bg-indigo-50 dark:bg-indigo-950/30",
                },
                {
                  Illustration: JobLinkIllustration,
                  step: "02",
                  title: "Add job offer",
                  desc: "Share the job posting URL or paste the description. We read the key requirements, keywords, and company context.",
                  bg: "bg-violet-50 dark:bg-violet-950/30",
                },
                {
                  Illustration: GenerateIllustration,
                  step: "03",
                  title: "Generate new CV",
                  desc: "Choose from 5 professional templates. Your tailored CV is generated instantly and saved to your library.",
                  bg: "bg-emerald-50 dark:bg-emerald-950/30",
                },
              ].map((item, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="card p-8 relative flex flex-col items-center text-center"
                >
                  <span className="absolute top-5 right-6 font-display text-3xl font-bold text-[var(--border)] select-none">
                    {item.step}
                  </span>
                  {/* Illustration */}
                  <div className={cn("w-28 h-28 rounded-2xl flex items-center justify-center mb-6 p-4", item.bg)}>
                    <item.Illustration />
                  </div>
                  <h3 className="font-display font-semibold text-[var(--text)] mb-2 text-lg">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                    {item.desc}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Built to get you interviews */}
        <section className="max-w-6xl mx-auto px-6 py-20">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="font-display text-3xl font-semibold text-[var(--text)] mb-8">
                Built to get you interviews
              </h2>
              <div className="space-y-4">
                {[
                  "Never fabricates experience — only enhances what you already have",
                  "Injects keywords from the job description to beat ATS filters",
                  "Rewrites your summary to speak directly to the role",
                  "5 professionally designed PDF templates to choose from",
                  "Saves every generated CV to your personal library",
                  "Dark & light mode, fully responsive on any device",
                ].map((feat, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.05 }}
                    className="flex items-start gap-3"
                  >
                    <CheckCircle2 size={17} className="text-accent mt-0.5 shrink-0" />
                    <span className="text-sm text-[var(--text-muted)]">{feat}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Office illustration */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="rounded-2xl overflow-hidden border border-[var(--border)] shadow-sm"
            >
              <OfficeIllustration />
            </motion.div>
          </div>
        </section>

        {/* CTA */}
        <section className="border-t border-[var(--border)] bg-[var(--surface)]">
          <div className="max-w-3xl mx-auto px-6 py-20 text-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              <h2 className="font-display text-3xl md:text-4xl font-semibold text-[var(--text)] mb-4">
                Ready to tailor your CV?
              </h2>
              <p className="text-[var(--text-muted)] mb-8">
                Join thousands of job seekers using AI to get more interviews.
              </p>
              <Link href="#auth" className="btn-primary px-8 py-3.5 text-base inline-flex">
                Get started for free <ArrowRight size={16} />
              </Link>
            </motion.div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] py-8 px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-md bg-accent flex items-center justify-center">
              <Sparkles size={10} className="text-white" />
            </div>
            <span className="text-sm font-medium text-[var(--text-muted)]">CV Tailor</span>
          </div>
          <p className="text-xs text-[var(--text-subtle)]">
            © {new Date().getFullYear()} CV Tailor. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
