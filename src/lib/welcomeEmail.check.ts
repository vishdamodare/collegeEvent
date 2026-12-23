import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { buildWelcomeEmail } from "@/lib/email";
import {
  claimAndSendWelcomeEmail,
  consumeNewlyCreatedUser,
  handleNewGoogleAccountWelcomeEmail,
  markUserNewlyCreated,
} from "@/lib/welcome-email";

const eq = (a: unknown, b: unknown, msg: string) => {
  if (JSON.stringify(a) !== JSON.stringify(b)) {
    throw new Error(`FAIL ${msg}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
  }
  console.log("ok  ", msg);
};

const assert = (cond: boolean, msg: string) => {
  if (!cond) throw new Error(`FAIL ${msg}`);
  console.log("ok  ", msg);
};

async function runTemplateChecks() {
  const withName = buildWelcomeEmail("  Priya   Sharma ");
  eq(withName.subject, "You're in! Welcome to CollegeEvent 🎉", "subject matches specification");
  assert(withName.html.includes("<h1>Hey Priya!</h1>"), "HTML populates dynamic first name");
  assert(withName.text.includes("Hey Priya!"), "Text populates dynamic first name");
  assert(withName.html.includes("#F3F5FB") && withName.html.includes("#0A0A0A"), "HTML uses existing emailWrapper card & backdrop");
  assert(withName.html.includes("#DC2229"), "HTML uses CollegeEvent brand red");
  assert(withName.html.includes("/logo-mark.png"), "HTML uses existing CollegeEvent logo asset");
  assert(withName.html.includes("https://collegeevent.in/"), "HTML contains website CTA URL");
  assert(
    withName.html.includes("https://chat.whatsapp.com/E0tj3teiSa078GAKG4ZldF"),
    "HTML contains WhatsApp community URL"
  );
  assert(
    withName.html.includes("https://www.instagram.com/college.event.in?jplx=d3psZjB4azY4MXMx"),
    "HTML contains Instagram URL"
  );
  assert(withName.html.includes("2026 CollegeEvent. All rights reserved."), "HTML contains copyright footer");

  for (const empty of ["", "   ", null, undefined]) {
    const fallback = buildWelcomeEmail(empty);
    assert(fallback.html.includes("<h1>Hey there!</h1>"), `fallback greeting for ${JSON.stringify(empty)}`);
    assert(fallback.text.includes("Hey there!"), `text fallback greeting for ${JSON.stringify(empty)}`);
  }

  const xss = buildWelcomeEmail("<script>alert(1)</script>");
  assert(!xss.html.includes("<script>"), "HTML escapes special characters in first name");
}

async function runDatabaseAndIdempotencyChecks() {
  const originalFetch = globalThis.fetch;
  let brevoCalls = 0;
  let failNextBrevo = false;
  let lastPayload: Record<string, unknown> | null = null;

  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    brevoCalls++;
    lastPayload = init?.body ? JSON.parse(String(init.body)) : null;
    if (failNextBrevo) {
      return new Response("Simulated Brevo 500 outage", { status: 500 });
    }
    return new Response(JSON.stringify({ messageId: `mock-${brevoCalls}` }), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  }) as typeof fetch;

  const originalApiKey = process.env.BREVO_API_KEY;
  const originalFrom = process.env.EMAIL_FROM;
  process.env.BREVO_API_KEY = process.env.BREVO_API_KEY || "mock-key-for-test";
  process.env.EMAIL_FROM = process.env.EMAIL_FROM || "CollegeEvent <tickets@collegeevent.in>";

  const ts = Date.now();
  const googleEmail = `welcome-test-google-${ts}@example.invalid`;
  const linkedEmail = `welcome-test-linked-${ts}@example.invalid`;
  const failEmail = `welcome-test-fail-${ts}@example.invalid`;
  const createdIds: string[] = [];

  try {
    // 1. New Google user -> welcome email sent once
    const googleUser = await prisma.user.create({
      data: {
        name: "Aarav Mehta",
        email: googleEmail,
        emailVerified: true,
        role: "STUDENT",
        accounts: {
          create: {
            providerId: "google",
            accountId: `google-sub-${ts}-1`,
          },
        },
      },
    });
    createdIds.push(googleUser.id);
    markUserNewlyCreated(googleUser.id);

    const r1 = await handleNewGoogleAccountWelcomeEmail(
      { userId: googleUser.id, providerId: "google" },
      consumeNewlyCreatedUser(googleUser.id)
    );
    eq(r1.sent, true, "new Google user receives welcome email");
    eq(brevoCalls, 1, "Brevo API called once for new Google user");
    eq((lastPayload as { to?: { email: string }[] } | null)?.to?.[0]?.email, googleEmail, "recipient email matches");
    assert(
      String((lastPayload as { htmlContent?: string } | null)?.htmlContent || "").includes("Hey Aarav!"),
      "email payload includes dynamic first name"
    );

    const savedGoogleUser = await prisma.user.findUnique({ where: { id: googleUser.id } });
    eq(savedGoogleUser?.welcomeEmailStatus, "SENT", "welcomeEmailStatus persisted as SENT");
    assert(Boolean(savedGoogleUser?.welcomeEmailSentAt), "welcomeEmailSentAt timestamp persisted");

    // 2. Duplicate OAuth callback / existing Google user re-login -> NO duplicate email
    const r2 = await handleNewGoogleAccountWelcomeEmail(
      { userId: googleUser.id, providerId: "google" },
      false
    );
    eq(r2.sent, false, "existing Google user does not receive duplicate welcome email");
    eq(brevoCalls, 1, "Brevo API call count remains 1 after repeat login/callback");

    // 3. Concurrent claim race -> only 1 wins
    const raceUser = await prisma.user.create({
      data: {
        name: "Concurrent Tester",
        email: `welcome-test-race-${ts}@example.invalid`,
        emailVerified: true,
        role: "STUDENT",
      },
    });
    createdIds.push(raceUser.id);
    const [raceA, raceB] = await Promise.all([
      claimAndSendWelcomeEmail(raceUser.id),
      claimAndSendWelcomeEmail(raceUser.id),
    ]);
    eq([raceA.sent, raceB.sent].filter(Boolean).length, 1, "concurrent duplicate claims send at most once");
    eq(brevoCalls, 2, "Brevo API called once for concurrent race");

    // 4. Existing email/password user linking Google -> NO welcome email
    const linkedUser = await prisma.user.create({
      data: {
        name: "Existing Credentials User",
        email: linkedEmail,
        emailVerified: true,
        role: "STUDENT",
        accounts: {
          create: [
            { providerId: "credentials", accountId: linkedEmail, password: "hashed" },
            { providerId: "google", accountId: `google-sub-${ts}-2` },
          ],
        },
      },
    });
    createdIds.push(linkedUser.id);
    const rLinked = await handleNewGoogleAccountWelcomeEmail(
      { userId: linkedUser.id, providerId: "google" },
      false
    );
    eq(rLinked.sent, false, "existing credentials user linking Google gets no welcome email");
    eq(brevoCalls, 2, "Brevo API not called for linked account");

    // 5. Email provider temporarily fails -> does not throw, records FAILED status
    failNextBrevo = true;
    const failUser = await prisma.user.create({
      data: {
        name: "",
        email: failEmail,
        emailVerified: true,
        role: "STUDENT",
        accounts: {
          create: {
            providerId: "google",
            accountId: `google-sub-${ts}-3`,
          },
        },
      },
    });
    createdIds.push(failUser.id);
    markUserNewlyCreated(failUser.id);

    const rFail = await handleNewGoogleAccountWelcomeEmail(
      { userId: failUser.id, providerId: "google" },
      consumeNewlyCreatedUser(failUser.id)
    );
    eq(rFail.sent, false, "provider failure handled gracefully without throwing");
    const savedFailUser = await prisma.user.findUnique({ where: { id: failUser.id } });
    eq(savedFailUser?.welcomeEmailStatus, "FAILED", "failed delivery status recorded");
    assert(Boolean(savedFailUser?.welcomeEmailError), "failure reason recorded");

    // 6. Better Auth databaseHooks end-to-end via internalAdapter.createOAuthUser & linkAccount
    failNextBrevo = false;
    const ctx = await auth.$context;
    const hookEmail = `welcome-test-hook-${ts}@example.invalid`;
    const oauthCreated = await ctx.internalAdapter.createOAuthUser(
      {
        name: "Rohan Verma",
        email: hookEmail,
        emailVerified: true,
      },
      {
        providerId: "google",
        accountId: `google-sub-${ts}-hook`,
      }
    );
    createdIds.push(oauthCreated.user.id);

    // Wait briefly for detached background task outside Next.js request scope
    for (let i = 0; i < 20; i++) {
      const check = await prisma.user.findUnique({
        where: { id: oauthCreated.user.id },
        select: { welcomeEmailStatus: true },
      });
      if (check?.welcomeEmailStatus === "SENT") break;
      await new Promise((r) => setTimeout(r, 100));
    }

    const hookUser = await prisma.user.findUnique({ where: { id: oauthCreated.user.id } });
    eq(hookUser?.welcomeEmailStatus, "SENT", "Better Auth createOAuthUser hook sent welcome email");
    eq(brevoCalls, 4, "Brevo API called once for Better Auth createOAuthUser");

    // Existing credentials user linking Google via Better Auth linkAccount -> NO welcome email
    const existingCredEmail = `welcome-test-cred-${ts}@example.invalid`;
    const existingCred = await prisma.user.create({
      data: {
        name: "Neha Kapoor",
        email: existingCredEmail,
        emailVerified: true,
        role: "STUDENT",
        accounts: {
          create: { providerId: "credentials", accountId: existingCredEmail, password: "hash" },
        },
      },
    });
    createdIds.push(existingCred.id);

    await ctx.internalAdapter.linkAccount({
      userId: existingCred.id,
      providerId: "google",
      accountId: `google-sub-${ts}-link`,
    });
    await new Promise((r) => setTimeout(r, 300));
    const linkedAfter = await prisma.user.findUnique({ where: { id: existingCred.id } });
    eq(linkedAfter?.welcomeEmailStatus, null, "Better Auth linkAccount did not send welcome email");
    eq(brevoCalls, 4, "Brevo API call count unchanged after linkAccount");
  } finally {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.BREVO_API_KEY;
    else process.env.BREVO_API_KEY = originalApiKey;
    if (originalFrom === undefined) delete process.env.EMAIL_FROM;
    else process.env.EMAIL_FROM = originalFrom;

    if (createdIds.length) {
      await prisma.user.deleteMany({ where: { id: { in: createdIds } } });
    }
  }
}

(async () => {
  await runTemplateChecks();
  if (process.argv.includes("--with-db")) {
    await runDatabaseAndIdempotencyChecks();
  }
  console.log("all welcome email checks passed");
  process.exit(0);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
