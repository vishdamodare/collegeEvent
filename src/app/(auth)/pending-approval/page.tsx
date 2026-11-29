"use client";

import { AuthCard } from "@/components/auth/AuthCard";
import { authClient } from "@/lib/auth-client";

export default function PendingApprovalPage() {

  const handleLogout = async () => {
    await authClient.signOut();
    window.location.replace("/login"); // hard nav: router.push keeps cached protected pages after logout
  };

  return (
    <AuthCard>
      <div className="py-6 flex flex-col items-center text-center">
        <div className="w-16 h-16 rounded-full bg-[var(--color-cobalt)]/20 text-[var(--color-cobalt)] border border-[var(--color-cobalt)]/30 flex items-center justify-center text-[32px] mb-6 shadow-[0_0_20px_rgba(77,159,255,0.2)]">
          ⏳
        </div>
        <h2 className="text-[26px] font-anton uppercase mb-2">Pending Approval</h2>
        <p className="text-[14.5px] text-text-muted mb-8 max-w-sm leading-relaxed">
          Your application has been received and our team is reviewing it now. Approval usually takes just a few minutes. Once you are approved, log in again and open “College page” to add your logo, photo and details. Your college page goes live from there.
        </p>
        
        <button 
          onClick={handleLogout} 
          className="w-full py-[16px] rounded-xl bg-card border border-border text-text-main font-bold hover:bg-card-hover transition-colors cursor-pointer"
        >
          Return to Login
        </button>
      </div>
    </AuthCard>
  );
}
