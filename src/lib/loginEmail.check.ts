import "dotenv/config";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { buildLoginWelcomeEmail, resolveLoginEmailSender } from "@/lib/email";
import { handleLoginWelcomeEmail } from "@/lib/welcome-email";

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

async function runTemplateAndSenderChecks() {
  const student = buildLoginWelcomeEmail({ name: "  Priya   Sharma ", role: "STUDENT" });
  eq(student.subject, "Welcome back to CollegeEvent, Priya! 🎉", "subject includes user first name");
  assert(student.html.includes("<h1>Welcome back, Priya!</h1>"), "HTML includes personalized heading");
  assert(student.html.includes("Congratulations on successfully logging in!"), "HTML includes login congratulations");
  assert(student.html.includes("#0A0A0A") && student.html.includes("#F3F5FB"), "HTML uses original dark backdrop and light card");
  assert(student.html.includes("background-color:#DC2229"), "HTML inlines brand red CTA button for Gmail/Outlook");
  assert(student.html.includes("/logo-mark.png"), "HTML uses PNG CollegeEvent logo for email client compatibility");
  assert(student.html.includes("/dashboard"), "student CTA points to /dashboard");
  assert(student.html.includes("2026 CollegeEvent. All rights reserved."), "HTML includes official footer");
  assert(student.html.includes("max-width: 600px"), "HTML uses responsive 600px container");
  assert(student.text.includes("Welcome back, Priya!"), "plain text includes personalized greeting");

  const organizer = buildLoginWelcomeEmail({ name: "Rohan", role: "ORGANIZER", college: "IIT Bombay" });
  assert(organizer.html.includes("/admin"), "organizer CTA points to /admin");
  assert(
    !organizer.html.includes("IIT Bombay") && !organizer.html.includes("&times;"),
    "login email omits college co-branding and shows only CollegeEvent"
  );

  const xss = buildLoginWelcomeEmail({ name: "<script>alert(1)</script>", role: "STUDENT" });
  assert(!xss.html.includes("<script>"), "HTML escapes special characters in name");

  eq(
    resolveLoginEmailSender(),
    "CollegeEvent Team <support@collegeevent.in>",
    "sender uses CollegeEvent Team <support@collegeevent.in>"
  );
}

async function runAuthAndRateLimitChecks() {
  const originalFetch = globalThis.fetch;
  let brevoCalls = 0;
  let failNextBrevo = false;
  let lastSenderName: string | undefined;

  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    brevoCalls++;
    const payload = init?.body ? (JSON.parse(String(init.body)) as { sender?: { name?: string } }) : null;
    lastSenderName = payload?.sender?.name;
    if (failNextBrevo) {
      return new Response("Simulated Brevo 500", { status: 500 });
    }
    return new Response(JSON.stringify({ messageId: `mock-login-${brevoCalls}` }), {
      status: 201,
      headers: { "Content-Type": "application/json" },
    });
  }) as typeof fetch;

  const originalApiKey = process.env.BREVO_API_KEY;
  const originalFrom = process.env.EMAIL_FROM;
  process.env.BREVO_API_KEY = process.env.BREVO_API_KEY || "mock-key-for-test";
  process.env.EMAIL_FROM = process.env.EMAIL_FROM || "CollegeEvent <tickets@collegeevent.in>";

  const ts = Date.now();
  const email = `login-test-${ts}@example.invalid`;
  const password = `TestPass!${ts}`;
  const createdIds: string[] = [];

  try {
    // Create an existing user (created 1 hour ago so signup grace window has passed)
    const signUpRes = await auth.api.signUpEmail({
      body: { email, password, name: "Ananya Verma" },
    });
    const userId = signUpRes.user.id;
    createdIds.push(userId);
    // Wait for signUpEmail's background session.create hook to finish before backdating createdAt
    await new Promise((r) => setTimeout(r, 300));

    await prisma.user.update({
      where: { id: userId },
      data: {
        createdAt: new Date(Date.now() - 60 * 60 * 1000),
        loginEmailSentAt: null,
      },
    });
    brevoCalls = 0;

    // 1. Failed login -> 0 emails
    let failed = false;
    try {
      await auth.api.signInEmail({ body: { email, password: "wrong-password" } });
    } catch {
      failed = true;
    }
    assert(failed, "wrong password rejected");
    await new Promise((r) => setTimeout(r, 100));
    eq(brevoCalls, 0, "failed login sends 0 emails");

    // 2. Duplicate sessionId -> 0 duplicate emails
    const dup1 = await handleLoginWelcomeEmail(userId, `sess-dup-${ts}`, { skipSignupGrace: true });
    const dup2 = await handleLoginWelcomeEmail(userId, `sess-dup-${ts}`, { skipSignupGrace: true });
    eq(dup1.sent, true, "first call for session sends email");
    eq(dup2.sent, false, "duplicate call for same session is skipped");
    eq(dup2.reason, "duplicate_session", "duplicate call reports duplicate_session");
    eq(brevoCalls, 1, "only 1 Brevo request made for duplicate session calls");
    assert(
      lastSenderName === "CollegeEvent Team",
      "Brevo payload uses CollegeEvent Team sender name"
    );

    // 3. Rate limiting -> second session within cooldown is skipped
    const rateLimited = await handleLoginWelcomeEmail(userId, `sess-new-${ts}`, { skipSignupGrace: true });
    eq(rateLimited.sent, false, "rapid second login is rate-limited");
    eq(rateLimited.reason, "rate_limited", "rate-limited call reports rate_limited");
    eq(brevoCalls, 1, "still only 1 Brevo request after rate limit");

    // 4. Provider failure restores loginEmailSentAt so next attempt can recover
    await prisma.user.update({ where: { id: userId }, data: { loginEmailSentAt: null } });
    failNextBrevo = true;
    const failedSend = await handleLoginWelcomeEmail(userId, `sess-fail-${ts}`, { skipSignupGrace: true });
    eq(failedSend.sent, false, "provider outage returns sent=false");
    eq(failedSend.reason, "provider_failed", "provider outage reports provider_failed");
    const afterFail = await prisma.user.findUnique({ where: { id: userId }, select: { loginEmailSentAt: true } });
    eq(afterFail?.loginEmailSentAt, null, "loginEmailSentAt rolled back on provider failure");
    failNextBrevo = false;

    // 5. Real Better Auth signInEmail triggers login email asynchronously
    await auth.api.signInEmail({ body: { email, password } });
    for (let i = 0; i < 20; i++) {
      if (brevoCalls >= 3) break;
      await new Promise((r) => setTimeout(r, 50));
    }
    eq(brevoCalls, 3, "successful Better Auth signInEmail sends login welcome email");

    // 6. Recent signup is skipped during grace window
    const freshUser = await prisma.user.create({
      data: { name: "Fresh User", email: `fresh-${ts}@example.invalid` },
    });
    createdIds.push(freshUser.id);
    const graceRes = await handleLoginWelcomeEmail(freshUser.id, `sess-fresh-${ts}`);
    eq(graceRes.sent, false, "recent signup skips login welcome email");
    eq(graceRes.reason, "recent_signup", "recent signup reports recent_signup");
  } finally {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.BREVO_API_KEY;
    else process.env.BREVO_API_KEY = originalApiKey;
    if (originalFrom === undefined) delete process.env.EMAIL_FROM;
    else process.env.EMAIL_FROM = originalFrom;

    if (createdIds.length > 0) {
      await prisma.session.deleteMany({ where: { userId: { in: createdIds } } });
      await prisma.account.deleteMany({ where: { userId: { in: createdIds } } });
      await prisma.user.deleteMany({ where: { id: { in: createdIds } } });
    }
    await prisma.$disconnect();
  }
}

async function main() {
  await runTemplateAndSenderChecks();
  await runAuthAndRateLimitChecks();
  console.log("all login email checks passed");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
