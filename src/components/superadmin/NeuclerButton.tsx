"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Radiation } from "lucide-react";
import { toast } from "sonner";
import { neuclerDeleteUser, neuclerLookup } from "@/actions/superadmin";

type Found = { name: string; email: string; role: string; events: number; registrations: number };

/**
 * "Neucler" panel: the super admin types the exact email of a student or organizer, sees who it is and what goes with them,
 * then deletes. Nothing can be deleted without typing an email, so there is no accidental one-click delete.
 */
export function NeuclerButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  const [busy, start] = useTransition();

  const reset = () => { setEmail(""); setFound(null); };
  const close = () => { if (!busy) { setOpen(false); reset(); } };

  const look = () =>
    start(async () => {
      const r = await neuclerLookup(email);
      if ("error" in r) { setFound(null); return void toast.error(r.error); }
      setFound(r);
    });

  const remove = () =>
    start(async () => {
      const r = await neuclerDeleteUser(found!.email);
      if ("error" in r) return void toast.error(r.error);
      toast.success(`${found!.name} was deleted.`);
      setOpen(false);
      reset();
      router.refresh();
    });

  return (
    <>
      {/* Sits in the super admin sidebar, styled like a nav item but red */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[14px] font-bold whitespace-nowrap text-red-500 hover:bg-red-500/10 cursor-pointer focus-visible:outline-2 focus-visible:outline-red-500"
      >
        <Radiation aria-hidden className="size-[18px]" />
        Neucler
      </button>

      {open && (
        <div role="dialog" aria-modal="true" aria-label="Neucler" className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/70 p-3" onClick={close}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl border border-red-500/40 bg-sa-card p-5 sm:p-6 shadow-2xl">
            <h2 className="font-anton text-2xl uppercase tracking-wide text-red-500">Neucler</h2>
            <p className="mt-2 text-[13.5px] text-sa-fg/70">
              Permanently delete a student or organizer. Enter their exact email. Deleting an organizer also deletes their events and every registration on them.
            </p>

            <form
              className="mt-4 flex flex-col sm:flex-row gap-2"
              onSubmit={(e) => { e.preventDefault(); look(); }}
            >
              <input
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setFound(null); }}
                placeholder="name@example.com"
                aria-label="Email of the user or organizer to delete"
                autoFocus
                autoComplete="off"
                className="min-w-0 flex-1 px-3 py-2.5 rounded-xl bg-sa-input border border-sa-fg/15 text-[14px] outline-none focus:border-red-500"
              />
              <button type="submit" disabled={busy || !email.trim()} className="px-4 py-2.5 rounded-xl border border-sa-fg/20 text-[14px] font-semibold hover:bg-sa-fg/5 disabled:opacity-40 cursor-pointer">
                {busy && !found ? "Checking…" : "Find"}
              </button>
            </form>

            {found && (
              <div className="mt-4 rounded-xl border border-red-500/30 bg-red-500/5 p-4">
                <p className="text-[14px] font-semibold">{found.name} <span className="text-[12px] font-bold text-red-500">· {found.role}</span></p>
                <p className="text-[13px] text-sa-fg/60 break-all">{found.email}</p>
                <ul className="mt-3 list-disc pl-5 text-[13.5px] text-sa-fg/75 space-y-1">
                  {found.role === "ORGANIZER" && <li>{found.events} event{found.events === 1 ? "" : "s"} they created, with their pages</li>}
                  <li>{found.registrations} registration{found.registrations === 1 ? "" : "s"} and ticket{found.registrations === 1 ? "" : "s"} linked to them</li>
                  <li>Their account, profile and sign-ins</li>
                </ul>
                <p className="mt-3 text-[12.5px] font-semibold text-red-500">This cannot be undone.</p>
              </div>
            )}

            <div className="mt-5 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
              <button type="button" onClick={close} disabled={busy} className="px-4 py-2.5 rounded-xl border border-sa-fg/15 text-[14px] font-semibold hover:bg-sa-fg/5 cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={remove}
                disabled={!found || busy}
                className="px-4 py-2.5 rounded-xl bg-red-600 text-white text-[14px] font-bold disabled:opacity-40 disabled:cursor-not-allowed enabled:hover:bg-red-500 cursor-pointer"
              >
                {busy && found ? "Deleting…" : "Delete forever"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
