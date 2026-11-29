import Link from "next/link";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { loadInvite } from "@/lib/teamInvite";
import { ROLE_LABEL, ROLE_SUMMARY, type InviteRole } from "@/lib/teamAccess";
import { AuthCard } from "@/components/auth/AuthCard";
import { InviteActions } from "./InviteActions";

export const dynamic = "force-dynamic";

export default async function TeamInvitePage({ searchParams }: { searchParams: Promise<{ id?: string; token?: string }> }) {
  const { id = "", token = "" } = await searchParams;
  const invite = await loadInvite(id, token);

  if (!invite) {
    return (
      <AuthCard>
        <h2 className="text-[30px] leading-tight">This link isn&apos;t valid</h2>
        <p className="mt-3 text-[15px] text-text-muted leading-relaxed max-w-sm">
          The invitation may have expired, been used already, or been replaced by a newer one. Ask the person who invited you to send a new invitation.
        </p>
        <Link href="/" className="btn btn-primary mt-6 inline-flex">Go to CollegeEvent</Link>
      </AuthCard>
    );
  }

  const session = await auth.api.getSession({ headers: await headers() });
  const existing = await prisma.user.findFirst({ where: { email: { equals: invite.email, mode: "insensitive" } }, select: { id: true } });
  const role = (["ADMIN", "EDITOR", "VIEWER"].includes(invite.role) ? invite.role : "VIEWER") as InviteRole;
  const here = `/team-invite?id=${encodeURIComponent(id)}&token=${encodeURIComponent(token)}`;
  const mode = session?.user
    ? session.user.email.toLowerCase() === invite.email.toLowerCase() ? "accept" : "wrong-account"
    : existing ? "login" : "create";

  return (
    <AuthCard>
      <p className="text-[13px] font-semibold uppercase tracking-wide text-text-faint">Team invitation</p>
      <h2 className="mt-1 text-[30px] sm:text-[34px] leading-tight">Join {invite.college}</h2>
      <p className="mt-3 text-[15px] text-text-muted leading-relaxed">
        <strong className="text-text-main">{invite.inviter}</strong> invited <strong className="text-text-main break-all">{invite.email}</strong> to help run events for {invite.college}.
      </p>
      <div className="mt-5 rounded-xl border border-border bg-card p-4">
        <p className="text-[13px] text-text-faint">Your access</p>
        <p className="text-[18px] font-bold">{ROLE_LABEL[role]}</p>
        <p className="mt-1 text-[14px] text-text-muted leading-relaxed">{ROLE_SUMMARY[role]}</p>
      </div>
      <div className="mt-6">
        <InviteActions mode={mode} id={id} token={token} email={invite.email} here={here} signedInAs={session?.user?.email ?? null} />
      </div>
    </AuthCard>
  );
}
