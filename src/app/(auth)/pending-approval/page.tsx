"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, Loader2, ShieldAlert } from "lucide-react";
import { AuthCard } from "@/components/auth/AuthCard";
import { authClient } from "@/lib/auth-client";
import { getMyApprovalStatus, type ApprovalStatus } from "@/actions/auth/approvalStatus";

const POLL_MS = 5000;

export default function PendingApprovalPage() {
  const [status, setStatus] = useState<ApprovalStatus>("PENDING");
  const [approvalTarget, setApprovalTarget] = useState<"SUPER_ADMIN" | "COLLEGE_ADMIN">("SUPER_ADMIN");
  const [collegeName, setCollegeName] = useState<string | undefined>(undefined);
  const redirecting = useRef(false);

  const handleLogout = async () => {
    await authClient.signOut();
    window.location.replace("/login"); // hard nav: router.push keeps cached protected pages after logout
  };

  const check = useCallback(async () => {
    if (redirecting.current) return;
    try {
      const { status: next, approvalTarget: target, college } = await getMyApprovalStatus();
      if (target) setApprovalTarget(target);
      if (college) setCollegeName(college);
      if (next === "APPROVED") {
        redirecting.current = true;
        setStatus("APPROVED");
        // Hard navigation: the dashboard reads approval from the database, so no new login is needed
        setTimeout(() => window.location.replace("/admin"), 900);
      } else if (next === "SIGNED_OUT") {
        redirecting.current = true;
        window.location.replace("/login");
      } else if (next === "NOT_ORGANIZER") {
        redirecting.current = true;
        window.location.replace("/");
      } else {
        setStatus(next);
      }
    } catch {
      // Offline or a server hiccup: keep the screen as it is and try again on the next tick
    }
  }, []);

  useEffect(() => {
    const initial = setTimeout(() => {
      void check();
    }, 0);
    const timer = setInterval(() => document.visibilityState === "visible" && void check(), POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && void check(); // returning to the tab checks straight away
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [check]);

  const copy: Record<string, { icon: React.ReactNode; title: string; body: string }> = {
    PENDING: {
      icon: <Clock className="w-7 h-7" aria-hidden />,
      title: "Pending Approval",
      body:
        approvalTarget === "COLLEGE_ADMIN"
          ? `Your request to join ${collegeName || "your college"} has been sent to the college's existing admin team for approval. Stay on this page: it updates by itself and takes you straight in once approved.`
          : "Your application has been received and our team is reviewing it now. Approval usually takes just a few minutes. Stay on this page: it updates by itself and takes you straight in the moment you are approved.",
    },
    APPROVED: { icon: <CheckCircle2 className="w-7 h-7" aria-hidden />, title: "You're approved", body: "Taking you to your dashboard…" },
    REJECTED: {
      icon: <AlertTriangle className="w-7 h-7" aria-hidden />,
      title: "Not approved",
      body: "Your organizer application was not approved. If you think this is a mistake, please contact support.",
    },
    BLOCKED: {
      icon: <ShieldAlert className="w-7 h-7" aria-hidden />,
      title: "Account suspended",
      body: "Your organizer account has been suspended. Please contact support.",
    },
  };
  const c = copy[status] ?? copy.PENDING;

  return (
    <AuthCard>
      <div className="py-6 flex flex-col items-center text-center" role="status" aria-live="polite">
        <div className="w-16 h-16 rounded-full bg-[var(--color-cobalt)]/20 text-[var(--color-cobalt)] border border-[var(--color-cobalt)]/30 flex items-center justify-center text-[32px] mb-6 shadow-[0_0_20px_rgba(77,159,255,0.2)]">
          {c.icon}
        </div>
        <h2 className="text-[26px] font-anton uppercase mb-2">{c.title}</h2>
        <p className="text-[14.5px] text-text-muted mb-6 max-w-sm leading-relaxed">{c.body}</p>

        {(status === "PENDING" || status === "APPROVED") && (
          <p className="mb-8 inline-flex items-center gap-2 text-[13px] text-text-faint">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden /> {status === "APPROVED" ? "Opening your dashboard" : "Checking for approval"}
          </p>
        )}

        {status !== "APPROVED" && (
          <button
            onClick={handleLogout}
            className="w-full py-[16px] rounded-xl bg-card border border-border text-text-main font-bold hover:bg-card-hover transition-colors cursor-pointer"
          >
            Log out
          </button>
        )}
      </div>
    </AuthCard>
  );
}
