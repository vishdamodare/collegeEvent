"use client";

import { useState, useEffect, useTransition } from "react";
import { fuzzyRank } from "@/lib/fuzzy";
import {
  Search,
  Download,
  Mail,
  Inbox,
  Loader2,
  Phone,
} from "lucide-react";
import { getAdminParticipants, resendTicketEmail, toggleParticipantAttendance } from "@/actions/admin";
import { PageLoadingAnimation } from "@/components/shared/PageLoadingAnimation";
import { toast } from "sonner";

export default function ParticipantsPage() {
  const [participants, setParticipants] = useState<Awaited<ReturnType<typeof getAdminParticipants>>>([]);
  const [initialLoaded, setInitialLoaded] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [attendanceFilter, setAttendanceFilter] = useState("ALL");
  const [isPending, startTransition] = useTransition();

  const loadParticipants = async () => {
    const res = await getAdminParticipants();
    setParticipants(res);
    setInitialLoaded(true);
  };

  useEffect(() => {
    startTransition(async () => {
      await loadParticipants();
    });
  }, []);

  // Typo-tolerant search first (ranked best match first), then the attendance filter
  const ranked = fuzzyRank(participants, searchQuery, (p) => [
    { text: p.participantName, weight: 2 },
    p.college,
    p.email,
    p.ticketNumber,
    { text: p.eventName, weight: 1.5 },
  ]);
  const filtered = ranked.filter((p) => {
    if (attendanceFilter === "PRESENT") return p.checkedIn === true;
    if (attendanceFilter === "ABSENT") return p.checkedIn === false;
    return true;
  });

  const handleToggleAttendance = (id: string) => {
    startTransition(async () => {
      const res = await toggleParticipantAttendance(id);
      if (res.error) {
        toast.error(res.error);
      } else {
        toast.success(res.checkedIn ? "Checked in successfully!" : "Check-in removed.");
        await loadParticipants();
      }
    });
  };

  const [sendingId, setSendingId] = useState<string | null>(null);
  const handleSendEmail = async (id: string) => {
    if (sendingId) return;
    setSendingId(id);
    try {
      const res = await resendTicketEmail(id);
      if (res.error) toast.error(res.error);
      else toast.success(`Pass sent to ${res.to}`);
    } catch {
      toast.error("Couldn't send the pass. Check your connection and try again.");
    } finally {
      setSendingId(null);
    }
  };

  const handleExportCSV = () => {
    const headers = "Name,Email,Phone,College,Event Name,Ticket Code,Attendance\n";
    const rows = filtered
      .map(
        (p) =>
          `"${p.participantName}","${p.email}","${p.phone}","${p.college}","${p.eventName}","${p.ticketNumber}","${p.checkedIn ? "Present" : "Absent"}"`,
      )
      .join("\n");

    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.setAttribute("href", url);
    a.setAttribute("download", `registrations-export-${new Date().toISOString().slice(0, 10)}.csv`);
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-anton uppercase tracking-wider text-[var(--ink)]">Participants</h1>
          <p className="font-archivo text-[13px] text-[var(--ink-3)]">
            Everyone who registered for your events. Check people in or email them from here.
          </p>
        </div>
        <button
          onClick={handleExportCSV}
          className="flex items-center justify-center gap-2 py-3 px-5 rounded-xl border border-[var(--desk-line-strong)] bg-[var(--desk-raised)] hover:bg-[var(--desk-overlay)] text-[var(--ink)] font-bold text-[13.5px] font-archivo cursor-pointer transition-colors"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-archivo">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--ink-3)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, event, college or ticket..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-xl bg-[var(--desk-raised)] border border-[var(--desk-line-strong)] text-[var(--ink)] placeholder:text-[var(--ink-3)] text-[13.5px] outline-none focus:border-[var(--color-lime)]"
          />
        </div>

        <div className="relative">
          <select
            value={attendanceFilter}
            onChange={(e) => setAttendanceFilter(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-[var(--desk-raised)] border border-[var(--desk-line-strong)] text-[var(--ink)] text-[13.5px] outline-none appearance-none cursor-pointer focus:border-[var(--color-lime)]"
          >
            <option value="ALL" className="bg-[var(--desk-raised)] text-[var(--ink)]">All Attendance Status</option>
            <option value="PRESENT" className="bg-[var(--desk-raised)] text-[var(--ink)]">Checked-In (Present)</option>
            <option value="ABSENT" className="bg-[var(--desk-raised)] text-[var(--ink)]">Pending Check-in (Absent)</option>
          </select>
        </div>
      </div>

      {/* List / Table Section */}
      {!initialLoaded && isPending ? (
        <PageLoadingAnimation variant="organizer" label="Loading Participants" compact />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--desk-line)] bg-[var(--desk-raised)] p-16 text-center font-archivo max-w-lg mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-[var(--desk-overlay)] border border-[var(--desk-line-strong)] flex items-center justify-center text-2xl mx-auto mb-5">
            <Inbox className="w-6 h-6 text-[var(--ink-3)]" />
          </div>
          <h3 className="text-[var(--ink)] font-bold text-[17px] mb-1.5 uppercase tracking-wide">No Participants</h3>
          <p className="text-[var(--ink-3)] text-[13.5px] leading-relaxed">
            No registrations found matching the filters or event registrations have not started yet.
          </p>
        </div>
      ) : (
        <>
          {/* Phones: one ticket-stub card per registration */}
          <ul className="space-y-3 font-archivo md:hidden">
            {filtered.map((p) => {
              const initials = p.participantName
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((w) => w[0])
                .join("")
                .toUpperCase();
              return (
                <li
                  key={p.id}
                  className={`relative overflow-hidden rounded-2xl border bg-[var(--desk-raised)] shadow-xs ${
                    p.checkedIn ? "border-emerald-500/35" : "border-[var(--desk-line-strong)]"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`absolute inset-y-0 left-0 w-1 ${p.checkedIn ? "bg-[var(--stamp)]" : "bg-[var(--desk-line-strong)]"}`}
                  />

                  {/* Who */}
                  <div className="flex items-start gap-3 px-5 pt-5">
                    <span
                      aria-hidden
                      className="grid size-11 shrink-0 place-items-center rounded-full bg-[var(--desk-overlay)] text-[14px] font-bold text-[var(--ink)] ring-1 ring-[var(--desk-line-strong)]"
                    >
                      {initials || "?"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[16px] font-bold text-[var(--ink)]">{p.participantName}</p>
                      {p.college && <p className="truncate text-[12.5px] text-[var(--ink-3)]">{p.college}</p>}
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-bold ${
                        p.checkedIn
                          ? "bg-emerald-500/15 text-[var(--stamp)]"
                          : "bg-[var(--desk-overlay)] text-[var(--ink-2)]"
                      }`}
                    >
                      <span
                        aria-hidden
                        className={`size-1.5 rounded-full ${p.checkedIn ? "bg-[var(--stamp)]" : "bg-[var(--ink-3)]"}`}
                      />
                      {p.checkedIn ? "Checked in" : "Not yet"}
                    </span>
                  </div>

                  {/* Perforation: the stub tears here */}
                  <div aria-hidden className="relative my-4 h-px">
                    <span className="absolute inset-x-5 top-0 border-t border-dashed border-[var(--desk-line-strong)]" />
                    <span className="absolute -left-2 -top-2 size-4 rounded-full border border-[var(--desk-line-strong)] bg-[var(--desk)]" />
                    <span className="absolute -right-2 -top-2 size-4 rounded-full border border-[var(--desk-line-strong)] bg-[var(--desk)]" />
                  </div>

                  {/* What */}
                  <div className="px-5">
                    <p className="text-[14.5px] font-semibold leading-snug text-[var(--ink)]">{p.eventName}</p>
                    <p className="mt-2 inline-flex items-center rounded-md border border-[var(--desk-line)] bg-[var(--desk-overlay)] px-2 py-1 font-mono text-[12px] tracking-wide text-[var(--ink-2)]">
                      {p.ticketNumber}
                    </p>
                    <div className="mt-3 flex flex-col gap-1.5 text-[13px]">
                      <a href={`mailto:${p.email}`} className="inline-flex min-w-0 items-center gap-2 text-[var(--ink-2)] hover:text-[var(--ink)]">
                        <Mail className="size-3.5 shrink-0 text-[var(--ink-3)]" />
                        <span className="truncate">{p.email}</span>
                      </a>
                      {p.phone && (
                        <a href={`tel:${p.phone}`} className="inline-flex items-center gap-2 text-[var(--ink-2)] hover:text-[var(--ink)]">
                          <Phone className="size-3.5 shrink-0 text-[var(--ink-3)]" />
                          {p.phone}
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Do */}
                  <div className="mt-4 flex gap-2 border-t border-[var(--desk-line)] p-3">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleToggleAttendance(p.id)}
                      className={`flex-1 cursor-pointer rounded-xl py-3 text-[13.5px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:opacity-60 ${
                        p.checkedIn
                          ? "border border-[var(--desk-line-strong)] bg-[var(--desk)] text-[var(--ink-2)] hover:bg-[var(--desk-overlay)] hover:text-[var(--ink)]"
                          : "btn-primary"
                      }`}
                    >
                      {p.checkedIn ? "Undo check-in" : "Check in"}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSendEmail(p.id)}
                      disabled={sendingId !== null}
                      aria-label={`Resend pass email to ${p.participantName}`}
                      className="grid w-12 cursor-pointer place-items-center rounded-xl border border-[var(--desk-line-strong)] bg-[var(--desk)] text-[var(--ink-2)] transition-colors hover:bg-[var(--desk-overlay)] hover:text-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:cursor-wait disabled:opacity-50"
                    >
                      {sendingId === p.id ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>

          {/* Tablets and up: the table */}
          <div className="hidden rounded-2xl border border-[var(--desk-line-strong)] bg-[var(--desk-raised)] overflow-hidden font-archivo md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse block md:table">
                <thead className="hidden md:table-header-group">
                  <tr className="border-b border-[var(--desk-line)] text-[var(--ink-3)] text-[11px] font-bold uppercase tracking-wider bg-[var(--desk-overlay)]/50">
                    <th className="px-6 py-4">Participant Details</th>
                    <th className="px-6 py-4">Event & Ticket</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="block md:table-row-group divide-y divide-[var(--desk-line)] text-[13px] text-[var(--ink-2)]">
                  {filtered.map((p) => (
                    <tr key={p.id} className="block md:table-row px-4 py-3 md:p-0 hover:bg-[var(--desk-overlay)]/40 transition-colors">
                      <td className="block md:table-cell px-0 md:px-6 py-2 md:py-4">
                        <div className="font-bold text-[var(--ink)] text-[14px]">{p.participantName}</div>
                        <div className="text-[11px] text-[var(--ink-3)] mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 font-medium break-all">
                          <Mail className="w-3.5 h-3.5 text-[var(--ink-3)]" /> {p.email}
                          {p.phone && (
                            <>
                              <span className="text-[var(--desk-line-strong)]">|</span>
                              <Phone className="w-3.5 h-3.5 text-[var(--ink-3)]" /> {p.phone}
                            </>
                          )}
                        </div>
                        <div className="text-[11px] text-[var(--ink-3)] mt-1">{p.college}</div>
                      </td>
                      <td className="block md:table-cell px-0 md:px-6 py-2 md:py-4">
                        <div className="font-semibold text-[var(--ink)]">{p.eventName}</div>
                        <div className="text-[11px] font-mono text-[var(--color-lime)] mt-1 font-bold">
                          Pass ID: {p.ticketNumber}
                        </div>
                      </td>
                      <td className="block md:table-cell px-0 md:px-6 py-2 md:py-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                            p.checkedIn
                              ? "bg-emerald-500/15 text-[var(--stamp)] border border-emerald-500/30"
                              : "bg-[var(--desk-overlay)] text-[var(--ink-2)] border border-[var(--desk-line-strong)]"
                          }`}
                        >
                          {p.checkedIn ? "Checked In" : "Not Checked In"}
                        </span>
                      </td>
                      <td className="block md:table-cell px-0 md:px-6 py-2 md:py-4 md:text-right">
                        <div className="flex md:justify-end gap-2">
                          <button
                            disabled={isPending}
                            onClick={() => handleToggleAttendance(p.id)}
                            className="px-3 py-1.5 rounded-lg bg-[var(--desk-overlay)] hover:bg-[var(--desk)] text-[var(--ink)] font-medium text-[11px] border border-[var(--desk-line-strong)] transition-colors cursor-pointer disabled:opacity-60"
                          >
                            {p.checkedIn ? "Cancel Check-in" : "Check-in"}
                          </button>
                          <button
                            onClick={() => handleSendEmail(p.id)}
                            disabled={sendingId !== null}
                            className="p-1.5 rounded-lg border border-[var(--desk-line-strong)] bg-[var(--desk-raised)] hover:bg-[var(--desk-overlay)] text-[var(--ink-2)] hover:text-[var(--ink)] transition-colors cursor-pointer disabled:cursor-wait disabled:opacity-50"
                            title="Resend pass email"
                            aria-label={`Resend pass email to ${p.participantName}`}
                          >
                            {sendingId === p.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Mail className="w-4 h-4" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
