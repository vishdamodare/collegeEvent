"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, Eye, EyeOff, Loader2 } from "lucide-react";
import { AuthCard } from "@/components/auth/AuthCard";
import { listColleges, registerOrganizerAction } from "@/actions/auth/registerOrganizer";
import { sendSignupCode, verifySignupEmailCode } from "@/actions/auth/signupCode";
import { loginAction } from "@/actions/auth/login";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/utils/cn";

const ROLES = [
  "Faculty Coordinator",
  "Student Coordinator",
  "Club / Society President",
  "Fest Committee Member",
  "Student Council",
  "Other",
];

const inputClass =
  "w-full px-4 py-3.5 rounded-[12px] bg-card border border-border text-text-main text-[15px] outline-none transition-colors placeholder:text-text-faint focus:border-[var(--color-cobalt)]";

type Tab = "signup" | "login";

// Organizer entry point: create an organizer account or log in, then land in /admin.
export default function OrganizerAuthPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("signup");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [college, setCollege] = useState("");
  const [newCollege, setNewCollege] = useState(false); // false = join a listed college
  const [codeSent, setCodeSent] = useState(false); // inline verification row below email
  const [emailVerified, setEmailVerified] = useState(false);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isVerifyingCode, setIsVerifyingCode] = useState(false);
  const [code, setCode] = useState("");
  const [resendIn, setResendIn] = useState(0);
  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);
  const [colleges, setColleges] = useState<string[] | null>(null); // null = still loading
  useEffect(() => {
    listColleges().then(setColleges).catch(() => setColleges([]));
  }, []);
  const [department, setDepartment] = useState("");
  const [position, setPosition] = useState("");
  const [password, setPassword] = useState("");

  const switchTab = (next: Tab) => {
    setTab(next);
    setError(null);
  };

  const signIn = async () => {
    const { error: signInError } = await authClient.signIn.email({ email, password });
    if (signInError) throw new Error(signInError.message || "Invalid email or password.");
    router.push("/admin");
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !phone.trim() || !college.trim() || !department.trim() || !position || !password) {
      setError("Please fill in all fields");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (!emailVerified) {
      if (!codeSent) {
        setError("Please verify your official email first by clicking Send code.");
        return;
      }
      if (!/^\d{4}$/.test(code)) {
        setError("Enter the 4-digit code sent to your email and click Verify.");
        return;
      }
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await registerOrganizerAction({ name, email, phone, college, newCollege, department, position, password, emailCode: code });
      if (!res.success) {
        setError(res.error || "Sign up failed");
        return;
      }
      await signIn();
    } catch (err) {
      setError((err as Error)?.message || "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Emails a 4-digit code inline (also used by "Resend code")
  const requestCode = async () => {
    if (!email.trim()) {
      setError("Enter your official email first.");
      return;
    }
    setIsSendingCode(true);
    setError(null);
    try {
      const res = await sendSignupCode(email);
      if (!res.success) {
        setError(res.error || "Could not send the code");
        if (res.resendAfterSec) setResendIn(res.resendAfterSec);
        return;
      }
      setCode("");
      setEmailVerified(false);
      setCodeSent(true);
      setResendIn(res.resendAfterSec ?? 45);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsSendingCode(false);
    }
  };

  const handleVerifyInline = async () => {
    if (!/^\d{4}$/.test(code)) {
      setError("Enter the 4-digit code from your email");
      return;
    }
    setIsVerifyingCode(true);
    setError(null);
    try {
      const res = await verifySignupEmailCode(email, code);
      if (!res.success) {
        setError(res.error || "Incorrect verification code");
        return;
      }
      setEmailVerified(true);
    } catch {
      setError("Could not verify the code. Please try again.");
    } finally {
      setIsVerifyingCode(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your email and password");
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      const pre = await loginAction({ email, password });
      if (!pre.success) {
        setError(pre.error || "Login failed");
        return;
      }
      await signIn();
    } catch (err) {
      setError((err as Error)?.message || "Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const passwordField = (autoComplete: string) => (
    <div className="relative">
      <input
        type={showPassword ? "text" : "password"}
        placeholder={tab === "signup" ? "Password (8+ characters)" : "Password"}
        autoComplete={autoComplete}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className={`${inputClass} pr-12`}
        aria-label="Password"
      />
      <button
        type="button"
        onClick={() => setShowPassword((s) => !s)}
        aria-label={showPassword ? "Hide password" : "Show password"}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-text-faint hover:text-text-main cursor-pointer"
      >
        {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
      </button>
    </div>
  );

  const submitButton = (label: string, busy: string) => (
    <button
      type="submit"
      disabled={isSubmitting}
      className="btn btn-primary w-full mt-2 py-[16px] text-[16px] font-bold flex justify-center items-center gap-2 cursor-pointer disabled:opacity-70"
    >
      {isSubmitting ? <><Loader2 className="w-5 h-5 animate-spin" /> {busy}</> : label}
    </button>
  );

  return (
    <AuthCard className="max-w-[540px]">
      <div className="mb-6 text-center">
        <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.14em] text-[var(--color-cobalt)] mb-3">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-cobalt)]" /> For organizers
        </span>
        <h2 className="text-[26px] sm:text-[28px] font-anton uppercase tracking-tight leading-[1.05] mb-2">
          {tab === "signup" ? "Host events on CollegeEvent" : "Organizer log in"}
        </h2>
        <p className="text-[14px] text-text-muted">
          {tab === "signup"
            ? "Create your organizer account to publish events and manage registrations."
            : "Welcome back. Manage your events and check-ins."}
        </p>
      </div>

      {/* Sign up / Log in switch */}
      <div role="tablist" className="grid grid-cols-2 p-1 mb-6 rounded-full bg-[var(--color-bg-elevated)] border border-border">
        {(["signup", "login"] as Tab[]).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => switchTab(t)}
            className={cn(
              "py-2.5 rounded-full text-[14px] font-bold transition-colors cursor-pointer",
              tab === t ? "bg-card text-text-main shadow-sm" : "text-text-faint hover:text-text-main"
            )}
          >
            {t === "signup" ? "Sign up" : "Log in"}
          </button>
        ))}
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-[13px] mb-5 font-semibold text-center">
          {error}
        </div>
      )}

      {tab === "signup" ? (
        <form onSubmit={handleSignup} className="flex flex-col gap-3.5" noValidate>
          <input type="text" placeholder="Full name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} aria-label="Full name" />

          {/* Official email + inline verification */}
          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="Official email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailVerified || codeSent) {
                    setEmailVerified(false);
                    setCodeSent(false);
                    setCode("");
                  }
                }}
                className={cn(inputClass, "flex-1 min-w-0")}
                aria-label="Official email"
              />
              {!emailVerified && (
                <button
                  type="button"
                  onClick={requestCode}
                  disabled={isSendingCode || resendIn > 0 || !email.trim()}
                  className="shrink-0 px-4 rounded-[12px] border border-border bg-[var(--color-bg-elevated)] text-[13px] font-bold text-text-main hover:border-[var(--color-lime)] transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                >
                  {isSendingCode
                    ? "Sending…"
                    : resendIn > 0
                      ? `Resend (${resendIn}s)`
                      : codeSent
                        ? "Resend"
                        : "Verify email"}
                </button>
              )}
            </div>

            {emailVerified ? (
              <p className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-emerald-400 px-1">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden />
                Email verified — you can now create your account.
              </p>
            ) : codeSent ? (
              <div className="rounded-[12px] border border-border bg-[var(--color-bg-elevated)]/60 p-3 space-y-2">
                <p className="text-[12.5px] text-text-muted">
                  Enter the 4-digit code sent to <strong className="text-text-main break-all">{email}</strong>
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={4}
                    placeholder="0000"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    className={cn(inputClass, "flex-1 min-w-0 text-center text-[18px] tracking-[0.45em] font-bold py-2.5")}
                    aria-label="4-digit verification code"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyInline}
                    disabled={isVerifyingCode || code.length !== 4}
                    className="shrink-0 px-4 rounded-[12px] bg-[var(--color-lime)] text-white text-[13px] font-bold hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
                  >
                    {isVerifyingCode ? "Checking…" : "Verify"}
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <input type="tel" placeholder="Phone number" autoComplete="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} aria-label="Phone number" />
          <div role="group" aria-label="College" className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-card p-1 text-[13px] font-semibold">
            {([[false, "Join a college"], [true, "Register my college"]] as const).map(([v, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={newCollege === v}
                onClick={() => { setNewCollege(v); setCollege(""); }}
                className={cn("rounded-lg py-2.5 transition-colors cursor-pointer", newCollege === v ? "bg-[var(--color-lime)] text-white" : "text-text-muted hover:text-text-main")}
              >
                {label}
              </button>
            ))}
          </div>
          {newCollege ? (
            <>
              <input type="text" placeholder="Full college name, e.g. Atharva College of Engineering" value={college} onChange={(e) => setCollege(e.target.value)} className={inputClass} aria-label="College name" />
              <p className="text-[12px] text-text-faint -mt-1.5">You become this college&apos;s first organizer. Our team approves it, then you add your logo, photo and details and your college page goes live.</p>
            </>
          ) : (
            <>
              <select
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                aria-label="College or university"
                className={cn(inputClass, "appearance-none cursor-pointer", !college && "text-text-faint")}
              >
                <option value="" disabled>{colleges === null ? "Loading colleges…" : colleges.length ? "Select your college" : "No colleges listed yet"}</option>
                {(colleges ?? []).map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <p className="text-[12px] text-text-faint -mt-1.5">Joining as a club or department? Pick your college. Not listed? Choose “Register my college”.</p>
            </>
          )}
          <input type="text" placeholder="Department / Club (e.g. Coding Club, CSE Dept)" value={department} onChange={(e) => setDepartment(e.target.value)} className={inputClass} aria-label="Department or club" />
          <select
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            aria-label="Your role"
            className={cn(inputClass, "appearance-none cursor-pointer", !position && "text-text-faint")}
          >
            <option value="" disabled>Your role</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          {passwordField("new-password")}
          <button
            type="submit"
            disabled={isSubmitting || !emailVerified}
            className="btn btn-primary w-full mt-2 py-[16px] text-[16px] font-bold flex justify-center items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? <><Loader2 className="w-5 h-5 animate-spin" /> Creating account…</> : "Create account"}
          </button>
        </form>
      ) : (
        <form onSubmit={handleLogin} className="flex flex-col gap-3.5" noValidate>
          <input type="email" placeholder="Email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} aria-label="Email" />
          {passwordField("current-password")}
          <Link href="/forgot-password" className="self-end text-[13px] font-semibold text-[var(--color-lime)] hover:underline">
            Forgot password?
          </Link>
          {submitButton("Log in", "Logging in…")}
        </form>
      )}

      <p className="text-center mt-6 text-[14px] text-text-muted">
        Not an organizer?{" "}
        <Link href="/signup" className="text-[var(--color-lime)] font-bold hover:underline">
          Join as a student
        </Link>
      </p>
    </AuthCard>
  );
}
