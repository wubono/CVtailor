"use client";

import { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import {
  User,
  Mail,
  Lock,
  Save,
  Loader2,
  Sun,
  Moon,
  Monitor,
  CheckCircle2,
  ArrowLeft,
  Camera,
} from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

type ThemeOption = "light" | "dark" | "system";

const THEME_OPTIONS: { value: ThemeOption; label: string; icon: React.ElementType; desc: string }[] = [
  { value: "light", label: "Light", icon: Sun, desc: "Always light" },
  { value: "dark", label: "Dark", icon: Moon, desc: "Always dark" },
  { value: "system", label: "Auto", icon: Monitor, desc: "Follows your system" },
];

export default function ProfilePage() {
  const supabase = createClient();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Profile fields
  const [originalName, setOriginalName] = useState("");
  const [originalAvatarPath, setOriginalAvatarPath] = useState<string | null>(null);
  const [avatarStoragePath, setAvatarStoragePath] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  // Password fields
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        setEmail(user.email ?? "");

        const name = user.user_metadata?.full_name ?? "";
        setFullName(name);
        setOriginalName(name);

        const { data: profile } = await supabase
          .from("profiles")
          .select("avatar_url")
          .eq("id", user.id)
          .single();

        // Prefer profiles table; fall back to auth user metadata
        const storedPath = profile?.avatar_url ?? (user.user_metadata?.avatar_url as string | null) ?? null;
        setAvatarStoragePath(storedPath);
        setOriginalAvatarPath(storedPath);

        // If it's a storage path (not a legacy http URL), create a signed URL
        if (storedPath && !storedPath.startsWith("http")) {
          const { data: signed } = await supabase.storage
            .from("cv-photos")
            .createSignedUrl(storedPath, 3600);
          setAvatarUrl(signed?.signedUrl ?? null);
        } else {
          setAvatarUrl(storedPath);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Dirty tracking
  const profileDirty = fullName !== originalName || !!avatarFile || avatarStoragePath !== originalAvatarPath;
  const passwordDirty = newPassword.length >= 8 && newPassword === confirmPassword;
  const anyDirty = profileDirty || passwordDirty;

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/png", "image/jpeg"].includes(file.type)) { toast.error("Please select a PNG or JPG file"); return; }
    if (file.size > 5 * 1024 * 1024) { toast.error("Image must be under 5 MB"); return; }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  async function handleSaveAll(e: React.FormEvent) {
    e.preventDefault();
    if (!anyDirty) return;

    // Validate password if provided
    if (newPassword && newPassword !== confirmPassword) {
      toast.error("Passwords don't match");
      return;
    }
    if (newPassword && newPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // 1. Upload new photo if selected
      let newStoragePath = avatarStoragePath;
      let newAvatarDisplayUrl = avatarUrl;
      if (avatarFile) {
        const ext = avatarFile.name.split(".").pop()?.toLowerCase() ?? "jpg";
        const path = `${user.id}/avatar.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("cv-photos")
          .upload(path, avatarFile, { upsert: true });
        if (uploadError) throw uploadError;
        // Create a 1-hour signed URL for display
        const { data: signed } = await supabase.storage
          .from("cv-photos")
          .createSignedUrl(path, 3600);
        newStoragePath = path;
        newAvatarDisplayUrl = signed?.signedUrl ?? null;
      }

      // 2. Update auth user metadata — name + avatar path (always writable, bypasses profiles RLS)
      if (profileDirty) {
        const { error: authError } = await supabase.auth.updateUser({
          data: { full_name: fullName, avatar_url: newStoragePath ?? null },
        });
        if (authError) throw authError;
      }

      // 3. Upsert profiles table — store the storage PATH (not the signed URL)
      if (profileDirty) {
        const { error: profileError } = await supabase
          .from("profiles")
          .upsert({
            id: user.id,
            full_name: fullName,
            avatar_url: newStoragePath,
            updated_at: new Date().toISOString(),
          });
        if (profileError) {
          // If table doesn't exist yet, warn but don't block
          console.warn("[profile] profiles upsert failed:", profileError.message);
        }
      }

      // 4. Change password if provided
      if (passwordDirty) {
        const { error: pwError } = await supabase.auth.updateUser({ password: newPassword });
        if (pwError) throw pwError;
      }

      // Reset state
      setOriginalName(fullName);
      setAvatarStoragePath(newStoragePath);
      setOriginalAvatarPath(newStoragePath);
      setAvatarUrl(newAvatarDisplayUrl);
      setAvatarFile(null);
      setAvatarPreview(null);
      setNewPassword("");
      setConfirmPassword("");

      toast.success("All changes saved!");
      window.dispatchEvent(new CustomEvent("profile-updated"));
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to save changes");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 size={20} className="animate-spin text-[var(--text-muted)]" />
      </div>
    );
  }

  const displayPhoto = avatarPreview ?? avatarUrl;
  const avatarLetter = (fullName || email).charAt(0).toUpperCase();

  return (
    <form onSubmit={handleSaveAll} className="space-y-8 max-w-xl">
      {/* Back button + Title */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)] transition-all"
          title="Go back"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="font-display text-2xl font-semibold text-[var(--text)]">My Profile</h1>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">Manage your account settings and preferences.</p>
        </div>
      </div>

      {/* Avatar header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-6 flex items-center gap-5"
      >
        {/* Photo with upload overlay */}
        <div className="relative shrink-0 group">
          <div className="w-16 h-16 rounded-2xl overflow-hidden bg-accent/15 flex items-center justify-center">
            {displayPhoto ? (
              <img src={displayPhoto} alt="Profile" className="w-full h-full object-cover" />
            ) : (
              <span className="text-2xl font-bold text-accent">{avatarLetter}</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="absolute inset-0 rounded-2xl flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
            title="Change photo"
          >
            <Camera size={18} className="text-white" />
          </button>
          <input ref={fileInputRef} type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" className="hidden" onChange={handlePhotoChange} />
        </div>

        <div>
          <p className="font-semibold text-[var(--text)]">{fullName || email.split("@")[0]}</p>
          <p className="text-sm text-[var(--text-muted)]">{email}</p>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="text-xs text-accent hover:underline mt-1"
          >
            {displayPhoto ? "Change photo" : "Upload photo"}
          </button>
        </div>
      </motion.div>

      {/* Account Details */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="card p-6 space-y-5"
      >
        <div className="flex items-center gap-3 mb-1">
          <div className="w-7 h-7 rounded-lg bg-accent/10 flex items-center justify-center">
            <User size={14} className="text-accent" />
          </div>
          <h2 className="font-medium text-[var(--text)]">Account Details</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="label">Full Name</label>
            <input
              className="input-base"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your name"
            />
          </div>
          <div>
            <label className="label">Email address</label>
            <div className="relative">
              <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-subtle)]" />
              <input className="input-base pl-9 opacity-60 cursor-not-allowed" value={email} disabled readOnly />
            </div>
            <p className="text-xs text-[var(--text-subtle)] mt-1">Email cannot be changed from this page.</p>
          </div>
        </div>
      </motion.div>

      {/* Change Password */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card p-6 space-y-5"
      >
        <div className="flex items-center gap-3 mb-1">
          <div className="w-7 h-7 rounded-lg bg-accent/10 flex items-center justify-center">
            <Lock size={14} className="text-accent" />
          </div>
          <h2 className="font-medium text-[var(--text)]">Change Password</h2>
          <p className="text-xs text-[var(--text-subtle)] ml-1">(optional)</p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="label">New Password</label>
            <input
              type="password"
              className="input-base"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
              minLength={8}
            />
          </div>
          <div>
            <label className="label">Confirm New Password</label>
            <input
              type="password"
              className="input-base"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat your new password"
            />
            {confirmPassword && newPassword !== confirmPassword && (
              <p className="text-xs text-red-500 mt-1">Passwords don&apos;t match</p>
            )}
            {confirmPassword && newPassword === confirmPassword && confirmPassword.length >= 8 && (
              <p className="text-xs text-accent flex items-center gap-1 mt-1">
                <CheckCircle2 size={11} /> Passwords match
              </p>
            )}
          </div>
        </div>
      </motion.div>

      {/* Theme Preference */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="card p-6 space-y-4"
      >
        <div className="flex items-center gap-3 mb-1">
          <div className="w-7 h-7 rounded-lg bg-accent/10 flex items-center justify-center">
            <Sun size={14} className="text-accent" />
          </div>
          <h2 className="font-medium text-[var(--text)]">Theme Preference</h2>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {THEME_OPTIONS.map((opt) => {
            const active = theme === opt.value;
            return (
              <button
                type="button"
                key={opt.value}
                onClick={() => setTheme(opt.value)}
                className={cn(
                  "flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-150",
                  active ? "border-accent bg-accent/5" : "border-[var(--border)] hover:border-accent/30 hover:bg-[var(--surface)]"
                )}
              >
                <opt.icon size={18} className={active ? "text-accent" : "text-[var(--text-muted)]"} />
                <span className={cn("text-sm font-medium", active ? "text-accent" : "text-[var(--text)]")}>{opt.label}</span>
                <span className="text-xs text-[var(--text-subtle)]">{opt.desc}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-[var(--text-subtle)]">Theme changes apply immediately and don&apos;t require saving.</p>
      </motion.div>

      {/* Single save button */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <button
          type="submit"
          disabled={saving || !anyDirty}
          className={cn("btn-primary w-full py-3", !anyDirty && "opacity-40 cursor-not-allowed")}
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          {saving ? "Saving…" : "Save all changes"}
        </button>
        {!anyDirty && (
          <p className="text-xs text-center text-[var(--text-subtle)] mt-2">
            Make a change above to enable saving.
          </p>
        )}
      </motion.div>
    </form>
  );
}
