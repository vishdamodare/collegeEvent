import { prisma } from "@/lib/prisma";
import { can, INVITE_ROLES, type Perm, type TeamLevel } from "@/lib/teamAccess";
import { createInviteToken, deleteInviteToken, inviteTokenIsValid, resendWaitSeconds } from "@/lib/teamInvite";

const eq = (a: unknown, b: unknown, m: string) => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`FAIL ${m}: got ${JSON.stringify(a)}`); console.log("ok  ", m); };

// The exact access matrix the product promises (one row per level, in this order of permissions)
const PERMS: Perm[] = ["events:write", "attendance", "certificates", "categories", "college", "team", "owner"];
const EXPECT: Record<TeamLevel, boolean[]> = {
  OWNER:  [true,  true,  true,  true,  true,  true,  true],
  ADMIN:  [true,  true,  true,  true,  true,  true,  false],
  EDITOR: [true,  false, false, false, false, false, false],
  VIEWER: [false, false, false, false, false, false, false],
};

(async () => {
  for (const level of Object.keys(EXPECT) as TeamLevel[]) eq(PERMS.map((p) => can(level, p)), EXPECT[level], `${level} permissions`);
  eq([...INVITE_ROLES], ["ADMIN", "EDITOR", "VIEWER"], "inviteable roles (OWNER can never be invited)");

  const id = `selfcheck-${Date.now()}`;
  const ident = `team-invite:${id}`;
  try {
    const t1 = await createInviteToken(id);
    eq(await inviteTokenIsValid(id, t1), true, "fresh token is valid");
    eq(await inviteTokenIsValid(id, t1 + "x"), false, "altered token rejected");
    eq(await inviteTokenIsValid(id + "x", t1), false, "token for another invite rejected");
    eq(await inviteTokenIsValid(id, ""), false, "empty token rejected");
    eq((await resendWaitSeconds(id)) > 0, true, "resend is throttled right after sending");
    const t2 = await createInviteToken(id);
    eq(await inviteTokenIsValid(id, t1), false, "resending kills the old link");
    eq(await inviteTokenIsValid(id, t2), true, "the new link works");
    await prisma.verification.updateMany({ where: { identifier: ident }, data: { expiresAt: new Date(Date.now() - 1000) } });
    eq(await inviteTokenIsValid(id, t2), false, "expired token rejected");
    const t3 = await createInviteToken(id);
    await deleteInviteToken(id);
    eq(await inviteTokenIsValid(id, t3), false, "deleted (used/removed) token rejected");
  } finally {
    await prisma.verification.deleteMany({ where: { identifier: ident } });
  }
  console.log("all checks passed");
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
