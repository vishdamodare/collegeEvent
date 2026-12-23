import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { serializeCookie, serializeSignedCookie } from "better-call";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireSuperAdminApi } from "@/lib/superadmin";
import { decryptCredential } from "@/lib/organizer-credentials";
import { recordUserVisit } from "@/lib/activity";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const authResult = await requireSuperAdminApi();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }

  let body: { userId?: string };
  try {
    body = (await req.json()) as { userId?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const userId = body.userId?.trim();
  if (!userId) {
    return NextResponse.json({ error: "Organization userId is required." }, { status: 400 });
  }

  const orgUser = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      role: true,
      name: true,
      organizerProfile: { select: { id: true, college: true } },
      organizerCredential: { select: { loginEmail: true, encryptedPassword: true } },
    },
  });

  if (!orgUser || !orgUser.organizerProfile) {
    return NextResponse.json({ error: "Organization account not found." }, { status: 404 });
  }

  if (orgUser.role === "SUPER_ADMIN") {
    return NextResponse.json({ error: "Cannot impersonate another Super Admin account." }, { status: 403 });
  }

  const plainPassword = orgUser.organizerCredential
    ? decryptCredential(orgUser.organizerCredential.encryptedPassword)
    : null;
  const loginEmail = orgUser.organizerCredential?.loginEmail ?? orgUser.email;

  // 1) Preferred path: sign in via Better Auth's email+password flow using the stored credential
  if (plainPassword) {
    try {
      const signInRes = await auth.api.signInEmail({
        body: { email: loginEmail, password: plainPassword },
        headers: await headers(),
        asResponse: true,
      });

      if (signInRes.ok) {
        const res = NextResponse.json({
          ok: true,
          redirectTo: "/admin",
          college: orgUser.organizerProfile.college,
          loginEmail,
        });
        const setCookies =
          typeof signInRes.headers.getSetCookie === "function"
            ? signInRes.headers.getSetCookie()
            : [];
        for (const cookie of setCookies) {
          res.headers.append("set-cookie", cookie);
        }
        return res;
      }
    } catch (err) {
      console.warn("[superadmin/credentials/login] signInEmail fallback to session issuance:", err);
    }
  }

  // 2) Fallback path (e.g., Google-only organizer accounts without a stored password):
  // issue a genuine Better Auth session for the org user and clear any cached Super Admin session_data cookie.
  const ctx = await auth.$context;
  const session = await ctx.internalAdapter.createSession(orgUser.id);
  const signedTokenCookie = await serializeSignedCookie(
    ctx.authCookies.sessionToken.name,
    session.token,
    ctx.secret,
    {
      ...ctx.authCookies.sessionToken.attributes,
      maxAge: ctx.sessionConfig.expiresIn,
    }
  );
  const clearCacheCookie = serializeCookie(ctx.authCookies.sessionData.name, "", {
    ...ctx.authCookies.sessionData.attributes,
    maxAge: 0,
  });

  void recordUserVisit(orgUser.id, { path: "/admin", source: "login" }).catch(() => {});

  const res = NextResponse.json({
    ok: true,
    redirectTo: "/admin",
    college: orgUser.organizerProfile.college,
    loginEmail,
  });
  res.headers.append("set-cookie", signedTokenCookie);
  res.headers.append("set-cookie", clearCacheCookie);
  return res;
}
