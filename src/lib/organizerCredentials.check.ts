import "dotenv/config";
import assert from "node:assert/strict";
import {
  createOrganizationWithCredentials,
  decryptCredential,
  encryptCredential,
  generateOrganizerPassword,
  getOrganizerCredentialsAndAnalytics,
  setOrganizationCredentialPassword,
} from "./organizer-credentials";
import { auth } from "./auth";
import { prisma } from "./prisma";

async function runUnitChecks() {
  process.env.BETTER_AUTH_SECRET =
    process.env.BETTER_AUTH_SECRET || "unit-test-secret-key-at-least-32-chars";

  const secret = "CE@test-S3cr3t!9876";
  const encrypted = encryptCredential(secret);
  assert.ok(encrypted.startsWith("v1:"), "Encrypted payload should start with version prefix");
  assert.notEqual(encrypted, secret, "Encrypted payload must not contain plaintext");
  assert.equal(decryptCredential(encrypted), secret, "Decryption must recover original password");

  // Tamper check
  const parts = encrypted.split(":");
  const tampered = `${parts[0]}:${parts[1]}:${parts[2]}:AAAA${parts[3].slice(4)}`;
  assert.equal(decryptCredential(tampered), null, "Tampered ciphertext must fail authentication tag");

  const p1 = generateOrganizerPassword("RVCE");
  const p2 = generateOrganizerPassword("RVCE");
  assert.ok(p1.length >= 14, "Generated password must be strong");
  assert.notEqual(p1, p2, "Generated passwords must be unique");
  console.log("Unit checks passed.");
}

async function runDbChecks() {
  const ctx = await auth.$context;
  const dashboard = await getOrganizerCredentialsAndAnalytics();

  assert.ok(dashboard.organizations.length >= 30, "Expected at least 30 organizations");
  const managedOrgs = dashboard.organizations.filter((o) =>
    o.loginEmail.toLowerCase().endsWith("@collegeevent.in")
  );
  assert.ok(managedOrgs.length >= 29, "Expected >=29 @collegeevent.in organizations");

  for (const org of managedOrgs) {
    assert.ok(org.hasStoredPassword && org.password, `Missing stored password for ${org.loginEmail}`);
  }

  // Verify Atharva University preserved password + Tech Circle provisioned password against Better Auth scrypt hash
  for (const email of ["atharvauniversity@collegeevent.in", "techcircle@collegeevent.in"]) {
    const orgRow = dashboard.organizations.find((o) => o.loginEmail === email);
    assert.ok(orgRow?.password, `Expected stored password for ${email}`);
    const acc = await prisma.account.findFirst({
      where: { userId: orgRow.userId, providerId: "credential" },
      select: { password: true },
    });
    assert.ok(acc?.password, `Expected credential account hash for ${email}`);
    const valid = await ctx.password.verify({ hash: acc.password, password: orgRow.password });
    assert.equal(valid, true, `Stored credential password failed Better Auth verification for ${email}`);
  }

  // Verify topClicksOrg matches real max clicks
  assert.ok(dashboard.summary.topClicksOrg, "Expected topClicksOrg highlight");
  const maxClicks = Math.max(...dashboard.organizations.map((o) => o.totalClicks));
  assert.equal(dashboard.summary.topClicksOrg.value, maxClicks);

  // Create + rotate + cleanup a synthetic organization
  const testSlug = `cred-check-${Date.now()}`;
  const testCollege = `Test Cred College ${Date.now()}`;
  const testEmail = `${testSlug}@collegeevent.in`;
  const created = await createOrganizationWithCredentials({
    college: testCollege,
    department: "Engineering",
    position: "Coordinator",
    name: "Test Organizer",
    email: testEmail,
  });
  assert.ok("ok" in created && created.ok, "Expected test organization creation to succeed");

  try {
    const newPass = "Updated@Pass2026";
    const rotated = await setOrganizationCredentialPassword({
      userId: created.userId,
      plainPassword: newPass,
    });
    assert.ok("ok" in rotated && rotated.ok, "Expected password rotation to succeed");

    const credRow = await prisma.organizerCredential.findUnique({
      where: { userId: created.userId },
      select: { encryptedPassword: true },
    });
    assert.ok(credRow, "Expected OrganizerCredential row to exist");
    assert.equal(decryptCredential(credRow.encryptedPassword), newPass, "Rotated encrypted password mismatch");

    const acc = await prisma.account.findFirst({
      where: { userId: created.userId, providerId: "credential" },
      select: { password: true },
    });
    assert.ok(acc?.password);
    assert.equal(
      await ctx.password.verify({ hash: acc.password, password: newPass }),
      true,
      "Rotated password must verify via Better Auth"
    );
  } finally {
    await prisma.user.delete({ where: { id: created.userId } }).catch(() => {});
    await prisma.college.deleteMany({ where: { name: testCollege } }).catch(() => {});
  }

  console.log("DB checks passed:", {
    totalOrgs: dashboard.summary.totalOrganizations,
    withCredentials: dashboard.summary.withCredentialsCount,
    topClicksOrg: dashboard.summary.topClicksOrg,
    topRegistrationsOrg: dashboard.summary.topRegistrationsOrg,
    topLoginsOrg: dashboard.summary.topLoginsOrg,
  });
}

async function main() {
  await runUnitChecks();
  if (process.argv.includes("--with-db")) {
    await runDbChecks();
  }
}

main()
  .catch((err) => {
    console.error("Verification failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect().catch(() => {});
  });
