"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import {
  Sparkles,
  FileText,
  Wand2,
  LayoutList,
  LogOut,
  Menu,
  ChevronRight,
  ChevronDown,
  User,
  LayoutDashboard,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { User as SupabaseUser } from "@supabase/supabase-js";

const NAV = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard", desc: "Overview & stats", exact: true },
  { href: "/my-cv", icon: FileText, label: "My CV", desc: "Upload & manage" },
  { href: "/generate", icon: Wand2, label: "Generate", desc: "Tailor to a job" },
  { href: "/cv-list", icon: LayoutList, label: "CV Library", desc: "All generated CVs" },
];

function UserDropdown({ user, avatarUrl, onSignOut }: { user: SupabaseUser | null; avatarUrl: string | null; onSignOut: () => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const displayName = user?.user_metadata?.full_name ?? user?.email?.split("@")[0] ?? "User";
  const email = user?.email ?? "";
  const avatarLetter = displayName.charAt(0).toUpperCase();

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-[var(--surface-2)] transition-all duration-150 group"
      >
        {/* Avatar */}
        <div className="w-7 h-7 rounded-full bg-accent/15 flex items-center justify-center shrink-0 overflow-hidden">
          {avatarUrl ? (
            <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="text-xs font-semibold text-accent">{avatarLetter}</span>
          )}
        </div>
        <div className="hidden sm:block text-left min-w-0">
          <p className="text-xs font-medium text-[var(--text)] leading-none truncate max-w-[120px]">{displayName}</p>
          <p className="text-xs text-[var(--text-subtle)] leading-none truncate max-w-[120px] mt-0.5">{email}</p>
        </div>
        <ChevronDown
          size={13}
          className={cn(
            "text-[var(--text-muted)] transition-transform duration-150 hidden sm:block",
            open && "rotate-180"
          )}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -4 }}
            transition={{ duration: 0.12 }}
            className="absolute right-0 top-full mt-1.5 w-52 bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-lg overflow-hidden z-50"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-[var(--border)]">
              <p className="text-xs font-semibold text-[var(--text)] truncate">{displayName}</p>
              <p className="text-xs text-[var(--text-subtle)] truncate mt-0.5">{email}</p>
            </div>
            {/* Items */}
            <div className="p-1.5 space-y-0.5">
              <Link
                href="/profile"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] transition-all"
              >
                <User size={14} />
                My Profile
              </Link>
              <button
                onClick={() => { setOpen(false); onSignOut(); }}
                className="flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-sm text-[var(--text-muted)] hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400 transition-all"
              >
                <LogOut size={14} />
                Sign out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    // Read avatar path from auth user metadata — always up-to-date, no RLS issues
    async function loadAvatar(currentUser: SupabaseUser) {
      const path = currentUser.user_metadata?.avatar_url as string | null;
      if (!path) { setAvatarUrl(null); return; }
      if (path.startsWith("http")) { setAvatarUrl(path); return; }
      const { data: signed } = await supabase.storage
        .from("cv-photos")
        .createSignedUrl(path, 3600);
      setAvatarUrl(signed?.signedUrl ?? null);
    }

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      if (data.user) loadAvatar(data.user);
    });

    // onAuthStateChange fires after updateUser() — picks up new name + avatar immediately
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) loadAvatar(session.user);
      else setAvatarUrl(null);
    });

    function handleProfileUpdated() {
      supabase.auth.getUser().then(({ data }) => {
        setUser(data.user);
        if (data.user) loadAvatar(data.user);
      });
    }
    window.addEventListener("profile-updated", handleProfileUpdated);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener("profile-updated", handleProfileUpdated);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSignOut() {
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  const Sidebar = ({ mobile = false }) => (
    <div className={cn("flex flex-col h-full", mobile ? "p-4" : "p-5")}>
      {/* Logo */}
      <Link href="/" className="flex items-center gap-2.5 mb-8 px-1">
        <div className="w-7 h-7 rounded-lg bg-accent flex items-center justify-center shrink-0">
          <Sparkles size={13} className="text-white" />
        </div>
        <span className="font-display font-semibold text-[var(--text)]">CV Tailor</span>
      </Link>

      {/* Nav */}
      <nav className="flex-1 space-y-1">
        {NAV.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 group",
                active
                  ? "bg-accent/10 text-accent"
                  : "text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
              )}
            >
              <item.icon size={17} className="shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-medium leading-none mb-0.5">{item.label}</div>
                <div className="text-xs text-[var(--text-subtle)] group-hover:text-[var(--text-muted)] leading-none">
                  {item.desc}
                </div>
              </div>
              {active && (
                <ChevronRight size={13} className="ml-auto text-accent opacity-60" />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-60 shrink-0 border-r border-[var(--border)] bg-[var(--surface)] sticky top-0 h-screen">
        <Sidebar />
      </aside>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-40 lg:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed top-0 left-0 bottom-0 w-72 bg-[var(--surface)] border-r border-[var(--border)] z-50 lg:hidden"
            >
              <Sidebar mobile />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile topbar */}
        <header className="lg:hidden sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/80 backdrop-blur-xl">
          <div className="flex items-center justify-between px-4 h-14">
            <button
              onClick={() => setMobileOpen(true)}
              className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[var(--surface-2)] text-[var(--text-muted)]"
            >
              <Menu size={18} />
            </button>
            <Link href="/" className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-md bg-accent flex items-center justify-center">
                <Sparkles size={11} className="text-white" />
              </div>
              <span className="font-display font-semibold text-sm text-[var(--text)]">CV Tailor</span>
            </Link>
            <UserDropdown user={user} avatarUrl={avatarUrl} onSignOut={handleSignOut} />
          </div>
        </header>

        {/* Desktop topbar */}
        <header className="hidden lg:flex sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--bg)]/80 backdrop-blur-xl">
          <div className="flex items-center justify-end gap-3 px-8 h-14 w-full">
            <UserDropdown user={user} avatarUrl={avatarUrl} onSignOut={handleSignOut} />
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-5xl w-full mx-auto">
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  );
}
