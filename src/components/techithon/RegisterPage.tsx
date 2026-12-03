"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signInWithGoogle } from "@/lib/auth-client";
import { updateStudentProfile } from "@/actions/profile";
import { registerForFreeEvent } from "@/actions/registrations";

type Profile = {
  phoneNumber: string | null; college: string; branch: string; academicYear: string; bio: string | null;
  gender: string | null; studentId: string | null; interests: string[]; profileImage: string | null;
};

const COBALT = { "--a": "#2B3CFF", "--a-ink": "#F6F4EC", "--ink": "#111218", "--paper": "#F4F3EE", "--pop": "#FF5A2D", "--sun": "#FFC21F" } as React.CSSProperties;
const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year", "Postgraduate"];
const SELF = "/techithon-27/register";

/** TECHITHON'27 registration, on its own page. Saves the student profile, then creates the registration and ticket. */
export function RegisterPage({ eventId, user, profile, ticketId }: {
  eventId: string | null;
  user: { name: string; email: string; isStudent: boolean } | null;
  profile: Profile | null;
  ticketId: string | null; // null: not registered; "": registered without a ticket yet
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ id: string; ticketNumber: string } | null>(null);
  const [f, setF] = useState({
    name: user?.name ?? "", phone: profile?.phoneNumber ?? "", college: profile?.college ?? "",
    branch: profile?.branch ?? "", year: profile?.academicYear ?? "",
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!eventId) return;
    if (!/^[0-9+\-\s]{10,15}$/.test(f.phone.trim())) { setError("Enter a valid phone number, for example 98765 43210."); return; }
    start(async () => {
      const saved = await updateStudentProfile({
        name: f.name.trim(), college: f.college.trim(), branch: f.branch.trim(), academicYear: f.year, phoneNumber: f.phone.trim(),
        bio: profile?.bio ?? "", gender: profile?.gender ?? "", studentId: profile?.studentId ?? "",
        interests: profile?.interests ?? [], profileImage: profile?.profileImage ?? "",
      });
      if (saved?.error) { setError(saved.error); return; }
      const reg = await registerForFreeEvent(eventId, { answers: {} });
      if (reg.error || !reg.ticket) { setError(reg.message || reg.error || "Registration didn't go through. Please try again."); return; }
      setDone({ id: reg.ticket.id, ticketNumber: reg.ticket.ticketNumber });
      router.refresh();
    });
  };

  const field = "mt-2 w-full rounded-xl border-[3px] border-[var(--ink)] bg-white px-4 py-3.5 text-lg text-[var(--ink)] outline-none transition focus:-translate-y-0.5 focus:shadow-[4px_4px_0_var(--ink)]";
  const btn = "inline-flex cursor-pointer items-center justify-center rounded-full px-9 py-4 text-lg font-bold transition hover:scale-105 disabled:cursor-wait disabled:opacity-70";

  let body: React.ReactNode;
  if (!eventId) {
    body = <p className="text-lg">Registration isn&apos;t open yet. Please check back soon.</p>;
  } else if (done || ticketId !== null) {
    const id = done?.id ?? ticketId;
    body = (
      <div className="text-center">
        <p className="tt-display tt-tight text-6xl leading-none sm:text-7xl">You&apos;re in!</p>
        <p className="mt-4 text-lg">You&apos;re registered for TECHITHON&apos;27.{done && <> Your ticket number is <strong>{done.ticketNumber}</strong>.</>}</p>
        <p className="mt-1 opacity-75">Show the QR code on your ticket at the entrance.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {id && <Link href={`/dashboard/tickets/${id}`} className={`${btn} bg-[var(--sun)] text-[var(--ink)]`}>View my ticket</Link>}
          <Link href="/techithon-27" className={`${btn} border-[3px] border-[var(--ink)] bg-white text-[var(--ink)]`}>Back to TECHITHON&apos;27</Link>
        </div>
      </div>
    );
  } else if (!user) {
    body = (
      <div className="text-center">
        <p className="text-lg">Sign in with Google to register. It takes one tap, and your ticket is saved to your account.</p>
        <button type="button" className={`${btn} mt-7 bg-[var(--ink)] text-white`}
          onClick={() => signInWithGoogle(SELF).then(({ error: err }) => { if (err) setError(err.message || "Couldn't reach Google sign-in. Please try again."); })}>
          Continue with Google
        </button>
      </div>
    );
  } else if (!user.isStudent) {
    body = <p className="text-lg">You&apos;re signed in as an organizer. Registration is for student accounts, so sign in with your student account to register.</p>;
  } else {
    body = (
      <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
        <label className="font-semibold sm:col-span-2">Full name<input required minLength={2} value={f.name} onChange={set("name")} autoComplete="name" className={field} /></label>
        <label className="font-semibold">Email<input value={user.email} readOnly className={`${field} bg-[#ecebe6] text-[var(--ink)]/70`} /></label>
        <label className="font-semibold">Phone<input required type="tel" inputMode="tel" value={f.phone} onChange={set("phone")} autoComplete="tel" placeholder="98765 43210" className={field} /></label>
        <label className="font-semibold sm:col-span-2">College<input required minLength={2} value={f.college} onChange={set("college")} placeholder="Atharva University" className={field} /></label>
        <label className="font-semibold">Branch<input required minLength={2} value={f.branch} onChange={set("branch")} placeholder="Computer Engineering" className={field} /></label>
        <label className="font-semibold">Year
          <select required value={f.year} onChange={set("year")} className={field}>
            <option value="">Choose your year</option>
            {YEARS.map((y) => <option key={y}>{y}</option>)}
          </select>
        </label>
        <div className="sm:col-span-2">
          <button type="submit" disabled={pending} className={`${btn} w-full bg-[var(--sun)] text-[var(--ink)] shadow-[5px_5px_0_var(--ink)] sm:w-auto`}>
            {pending ? "Registering…" : "Register for TECHITHON'27"}
          </button>
          <p className="mt-3 text-sm opacity-70">Free for all students. Your details are saved to your CollegeEvent profile.</p>
        </div>
      </form>
    );
  }

  return (
    <main className="tt relative min-h-screen overflow-hidden bg-[var(--a)] px-5 py-10 text-[var(--a-ink)] sm:py-16" style={COBALT}>
      <style>{`
        @keyframes rg-pop{from{scale:0}} @keyframes rg-float{50%{transform:translateY(-18px) rotate(6deg)}}
        @keyframes rg-in{from{opacity:0;transform:translateY(30px)}}
        .rg-shape{animation:rg-float 9s ease-in-out infinite,rg-pop 1s cubic-bezier(.34,1.56,.64,1) backwards}
        .rg-in{animation:rg-in .8s cubic-bezier(.2,.8,.2,1) backwards}
        @media (prefers-reduced-motion:reduce){.rg-shape,.rg-in{animation:none}}
      `}</style>
      <span aria-hidden className="rg-shape absolute -right-24 -top-16 size-[min(60vw,26rem)] rounded-full bg-[var(--pop)]" />
      <span aria-hidden className="rg-shape absolute -bottom-10 -left-10 size-[min(40vw,16rem)] bg-[var(--sun)] [clip-path:polygon(50%_0,100%_100%,0_100%)]" />

      <div className="relative mx-auto max-w-2xl">
        <Link href="/techithon-27" className="tt-display tt-tight block w-fit text-2xl">TECHITHON&apos;27</Link>
        <p className="rg-in mt-10 inline-flex items-center gap-3 rounded-full bg-[var(--paper)] py-1.5 pl-1.5 pr-5 text-sm font-bold text-[var(--ink)]">
          <span className="relative size-8 shrink-0"><Image src="/campuses/atharva-university-emblem.png" alt="" fill sizes="32px" className="object-contain" /></span>
          Atharva University, Mumbai
        </p>
        <h1 className="tt-display tt-wide rg-in mt-4 text-[clamp(2.4rem,8vw,4.6rem)] leading-[0.95] [animation-delay:.1s]">Register for TECHITHON&apos;27</h1>
        <p className="rg-in mt-3 text-lg opacity-90 [animation-delay:.2s]">Website Building Competition, Friday 4 December. Free for all students.</p>

        <section className="rg-in mt-8 rounded-[1.6rem] border-4 border-[var(--ink)] bg-[var(--paper)] p-6 text-[var(--ink)] shadow-[10px_10px_0_var(--ink)] sm:p-9 [animation-delay:.3s]">
          {body}
          {error && <p role="alert" className="mt-5 rounded-xl bg-[#ffe1d8] px-4 py-3 font-semibold text-[#9b2a0d]">{error}</p>}
        </section>
      </div>
    </main>
  );
}
