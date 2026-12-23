// One-off: register Atharva University + an approved organizer login. Run: npx tsx prisma/addAtharvaUniversity.ts
import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { auth } from "../src/lib/auth";

const EMAIL = "atharvauniversity@collegeevent.in";
const PASSWORD = "AtharvaUni@2026";
const COLLEGE = "Atharva University";

(async () => {
  await prisma.college.upsert({ where: { name: COLLEGE }, update: {}, create: { name: COLLEGE } });
  if (!(await prisma.user.findUnique({ where: { email: EMAIL } })))
    await auth.api.signUpEmail({ body: { email: EMAIL, password: PASSWORD, name: "Atharva University" } });
  await prisma.user.update({
    where: { email: EMAIL },
    data: {
      role: "ORGANIZER", emailVerified: true,
      organizerProfile: {
        upsert: {
          create: { college: COLLEGE, department: "Student Council", position: "Admin", verificationStatus: "APPROVED", approvedAt: new Date() },
          update: { college: COLLEGE, verificationStatus: "APPROVED" },
        },
      },
    },
  });
  console.log("done", EMAIL);
  process.exit(0);
})();
