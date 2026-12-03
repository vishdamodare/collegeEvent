"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { neuclerDeleteUser, neuclerPreview } from "@/actions/superadmin";

type Preview = { name: string; email: string; role: string; events: number; registrations: number };

/** Red "Neucler" button on a user row: opens a confirm box that spells out what will be wiped and asks for the email. */
export function NeuclerButton({ userId, name }: { userId: string; name: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [info, setInfo] = useState<Preview | null>(null);
  const [typed, setTyped] = useState("");
  const [busy, start] = useTransition();

  const show = async () => {
    setOpen(true);
    setTyped("");
    setInfo(null);
    const r = await neuclerPreview(userId);
    if ("error" in r) {
      toast.error(r.error);
      setOpen(false);
    } else setInfo(r);
  };

  const confirm = () =>
    start(async () => {
      const r = await neuclerDeleteUser(userId, typed);
      if ("error" in r) return void toast.error(r.error);
      toast.success(`${name} was deleted.`);
      setOpen(false);
      router.refresh();
    });

  const ready = !!info && typed.trim().toLowerCase() === info.email.toLowerCase();

  return (
    <>
      <button
        type="button"
        onClick={show}
        className="px-3 py-1.5 rounded-lg border border-red-500/40 text-[12.5px] font-bold text-red-500 hover:bg-red-500/10 cursor-pointer"
      >
        Neucler
      </button>

      {open && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-label={`Delete ${name}`}
          className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center bg-black/70 p-3"
          onClick={() => !busy && setOpen(false)}
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl border border-red-500/40 bg-sa-card p-5 sm:p-6 shadow-2xl">
            <h2 className="font-anton text-2xl uppercase tracking-wide text-red-500">Neucler this user?</h2>
            {!info ? (
              <p className="mt-4 text-[14px] text-sa-fg/60">Checking what would be deleted…</p>
            ) : (
              <>
                <p className="mt-3 text-[14px] text-sa-fg/80">
                  <b>{info.name}</b> ({info.role.toLowerCase()}) and their account will be permanently deleted. This cannot be undone.
                </p>
                <ul className="mt-3 list-disc pl-5 text-[13.5px] text-sa-fg/70 space-y-1">
                  {info.role === "ORGANIZER" && <li>{info.events} event{info.events === 1 ? "" : "s"} they created, including their pages</li>}
                  <li>{info.registrations} registration{info.registrations === 1 ? "" : "s"} and ticket{info.registrations === 1 ? "" : "s"} linked to them</li>
                </ul>
                <label className="mt-4 block text-[13px] text-sa-fg/60">
                  Type <b className="text-sa-fg break-all">{info.email}</b> to confirm
                  <input
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    autoFocus
                    autoComplete="off"
                    className="mt-1.5 w-full px-3 py-2.5 rounded-xl bg-sa-input border border-sa-fg/15 text-[14px] outline-none focus:border-red-500"
                  />
                </label>
              </>
            )}
            <div className="mt-5 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
              <button type="button" onClick={() => setOpen(false)} disabled={busy} className="px-4 py-2.5 rounded-xl border border-sa-fg/15 text-[14px] font-semibold hover:bg-sa-fg/5 cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={confirm}
                disabled={!ready || busy}
                className="px-4 py-2.5 rounded-xl bg-red-600 text-white text-[14px] font-bold disabled:opacity-40 disabled:cursor-not-allowed enabled:hover:bg-red-500 cursor-pointer"
              >
                {busy ? "Deleting…" : "Delete forever"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
