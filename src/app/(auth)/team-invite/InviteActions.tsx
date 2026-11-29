"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { acceptTeamInvite, createAccountAndAcceptInvite } from "@/actions/auth/teamInvite";

const inputClass =
  "w-full px-4 py-3.5 rounded-xl bg-card border border-border text-text-main text-[15px] outline-none transition-colors placeholder:text-text-faint focus:border-[var(--color-lime)]";

type Mode = "accept" | "login" | "create" | "wrong-account";

export function InviteActions({ mode, id, token, email, here, signedInAs }: { mode: Mode; id: string; token: string; email: string; here: string; signedInAs: string | null }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");

  // Hard navigation: the console reads the new access from the database on load
  const goIn = () => window.location.replace("/admin");

  const accept = async () => {
    setBusy(true);
    setError(null);
    const res = await acceptTeamInvite(id, token);
    if (res.success) return goIn();
    setError(res.error ?? "Something went wrong.");
    setBusy(false);
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await createAccountAndAcceptInvite(id, token, name, password);
    if (!res.success) {
      setError(res.error ?? "Something went wrong.");
      setBusy(false);
      return;
    }
    const signedIn = await authClient.signIn.email({ email: res.email ?? email, password });
    if (signedIn.error) {
      // The account and access exist; only the automatic sign-in failed
      window.location.replace("/login?callbackUrl=/admin");
      return;
    }
    goIn();
  };

  const logout = async () => {
    await authClient.signOut();
    window.location.replace(here);
  };

  const errorBox = error && (
    <div role="alert" className="mb-4 p-3.5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-[13px] font-semibold">
      {error}
    </div>
  );
  const primary = "btn btn-primary w-full !py-[15px] text-[16px] flex justify-center items-center gap-2 cursor-pointer disabled:opacity-70";

  if (mode === "accept") {
    return (
      <div>
        {errorBox}
        <button onClick={accept} disabled={busy} className={primary}>
          {busy ? <><Loader2 className="w-5 h-5 animate-spin" /> Accepting…</> : "Accept invitation"}
        </button>
      </div>
    );
  }

  if (mode === "login") {
    return (
      <div>
        <p className="mb-4 text-[14px] text-text-muted">You already have an account with this email. Log in to accept.</p>
        <Link href={`/login?callbackUrl=${encodeURIComponent(here)}`} className={primary}>Log in to accept</Link>
      </div>
    );
  }

  if (mode === "wrong-account") {
    return (
      <div>
        <p className="mb-4 text-[14px] text-text-muted">
          You&apos;re signed in as <strong className="text-text-main break-all">{signedInAs}</strong>, but this invitation is for <strong className="text-text-main break-all">{email}</strong>.
        </p>
        <button onClick={logout} className={primary}>Log out and continue</button>
      </div>
    );
  }

  return (
    <form onSubmit={create} className="flex flex-col gap-3.5" noValidate>
      {errorBox}
      <p className="text-[14px] text-text-muted">Create your account to accept. It will use <strong className="text-text-main break-all">{email}</strong>.</p>
      <input type="text" autoComplete="name" placeholder="Full name" aria-label="Full name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
      <input type="password" autoComplete="new-password" placeholder="Password (at least 8 characters)" aria-label="Password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
      <button type="submit" disabled={busy || !name.trim() || password.length < 8} className={primary}>
        {busy ? <><Loader2 className="w-5 h-5 animate-spin" /> Creating account…</> : "Create account and accept"}
      </button>
    </form>
  );
}
