import "dotenv/config";
import { auth } from "../src/lib/auth";
import { prisma } from "../src/lib/prisma";
import {
  decryptCredential,
  generateOrganizerPassword,
  upsertOrganizerCredential,
} from "../src/lib/organizer-credentials";

const KNOWN_SEED_PASSWORDS: Record<string, string | undefined> = {
  "atharvauniversity@collegeevent.in": process.env.ATHARVA_UNI_PASSWORD || "AtharvaUni@2026",
  "iitb.admin@collegeevent.in": process.env.IITB_PASSWORD,
  "atharva.admin@collegeevent.in": process.env.ATHARVA_PASSWORD,
  "chetanacollege@collegeevent.in": process.env.CHETANA_PASSWORD,
};

async function main() {
  const ctx = await auth.$context;

  const organizers = await prisma.organizerProfile.findMany({
    include: {
      user: {
        include: {
          accounts: true,
          organizerCredential: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  console.log(`Found ${organizers.length} organizations.`);

  let alreadyStored = 0;
  let preservedKnown = 0;
  let provisionedManaged = 0;
  let untouchedExternal = 0;

  for (const org of organizers) {
    const email = org.user.email.trim().toLowerCase();
    const existingCred = org.user.organizerCredential;

    if (existingCred && decryptCredential(existingCred.encryptedPassword)) {
      alreadyStored++;
      continue;
    }

    const credAccount = org.user.accounts.find((a) => a.providerId === "credential");

    // 1) Check if an existing seeded password is known and matches the stored hash
    const candidate = KNOWN_SEED_PASSWORDS[email];
    if (candidate && credAccount?.password) {
      const valid = await ctx.password.verify({ hash: credAccount.password, password: candidate });
      if (valid) {
        await upsertOrganizerCredential({
          userId: org.user.id,
          loginEmail: email,
          plainPassword: candidate,
        });
        preservedKnown++;
        console.log(`[preserved] ${email} (${org.college})`);
        continue;
      }
    }

    // 2) For CollegeEvent-managed accounts (@collegeevent.in), provision a fresh strong password
    // and sync Better Auth credential Account so Super Admin login & ID/pass copy both work.
    if (email.endsWith("@collegeevent.in")) {
      const plainPassword = generateOrganizerPassword(org.college);
      const hash = await ctx.password.hash(plainPassword);

      await prisma.$transaction(async (tx) => {
        await tx.user.update({
          where: { id: org.user.id },
          data: { emailVerified: true, passwordHash: hash },
        });
        if (credAccount) {
          await tx.account.update({
            where: { id: credAccount.id },
            data: { accountId: email, password: hash },
          });
        } else {
          await tx.account.create({
            data: {
              userId: org.user.id,
              accountId: email,
              providerId: "credential",
              password: hash,
            },
          });
        }
      });

      await upsertOrganizerCredential({
        userId: org.user.id,
        loginEmail: email,
        plainPassword,
      });

      provisionedManaged++;
      console.log(`[provisioned] ${email} (${org.college})`);
      continue;
    }

    // 3) Personal / external organizer accounts keep their own Google/personal auth intact
    untouchedExternal++;
    console.log(`[external-untouched] ${email} (${org.college}) — Super Admin can still 1-click impersonate or set a password.`);
  }

  console.log({
    total: organizers.length,
    alreadyStored,
    preservedKnown,
    provisionedManaged,
    untouchedExternal,
  });
}

main()
  .catch((err) => {
    console.error("Failed syncing organizer credentials:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
