// Idempotent seed for Techiee Community + approved Organizer credentials.
// Run: npx tsx prisma/addTechieeCommunity.ts
import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { generateOrganizerPassword } from "../src/lib/organizer-credentials";
import { ensureSeedOrganizer, uploadBanner } from "./seedBanner";

const LOGO_FILE =
  "/var/folders/kw/1fgz9xns3d73c4_b3s_2fx1m0000gn/T/TemporaryItems/NSIRD_screencaptureui_JjrO47/Screenshot 2027-01-02 at 5.45.37\u202fPM.png";
const BANNER_FILE =
  "/var/folders/kw/1fgz9xns3d73c4_b3s_2fx1m0000gn/T/TemporaryItems/NSIRD_screencaptureui_6empQU/Screenshot 2027-01-02 at 5.50.03\u202fPM.png";

(async () => {
  const email = "techiee@collegeevent.in";
  const password = generateOrganizerPassword("Techiee");

  const organizerId = await ensureSeedOrganizer({
    email,
    name: "Techiee",
    college: "Techiee Tech Community",
    department: "Technology & Coding",
    position: "Community Founder",
    password,
  });

  const [logoUrl, coverUrl] = await Promise.all([
    uploadBanner(organizerId, LOGO_FILE),
    uploadBanner(organizerId, BANNER_FILE),
  ]);

  // Ensure OrganizerProfile is APPROVED and carries Techiee's logo & banner for the Admin console
  await prisma.organizerProfile.updateMany({
    where: { userId: organizerId },
    data: {
      verificationStatus: "APPROVED",
      pageLogo: logoUrl,
      pageHero: coverUrl,
    },
  });

  await prisma.user.update({
    where: { id: organizerId },
    data: { image: logoUrl },
  });

  const existing = await prisma.community.findUnique({
    where: { slug: "techiee" },
    select: { id: true, slug: true },
  });

  const community = existing
    ? await prisma.community.update({
        where: { id: existing.id },
        data: {
          name: "Techiee",
          logoUrl,
          coverUrl,
          category: "Technology & Coding",
          communityType: "INDEPENDENT_STUDENT",
          visibility: "PUBLIC",
          description:
            "Techiee is a student-first tech community for developers, builders, AI enthusiasts, and hackathon teams across campuses. Share projects, join coding discussions, and discover tech events.",
          mission:
            "Empowering student builders to learn, ship projects, and collaborate across colleges.",
          rules:
            "1. Be respectful and constructive.\n2. Share real projects, resources, and tech discussions.\n3. No spam or unauthorized promotions.",
        },
      })
    : await prisma.community.create({
        data: {
          name: "Techiee",
          slug: "techiee",
          logoUrl,
          coverUrl,
          category: "Technology & Coding",
          communityType: "INDEPENDENT_STUDENT",
          visibility: "PUBLIC",
          description:
            "Techiee is a student-first tech community for developers, builders, AI enthusiasts, and hackathon teams across campuses. Share projects, join coding discussions, and discover tech events.",
          mission:
            "Empowering student builders to learn, ship projects, and collaborate across colleges.",
          rules:
            "1. Be respectful and constructive.\n2. Share real projects, resources, and tech discussions.\n3. No spam or unauthorized promotions.",
          creatorId: organizerId,
          memberCount: 1,
        },
      });

  await prisma.communityMember.upsert({
    where: {
      communityId_userId: {
        communityId: community.id,
        userId: organizerId,
      },
    },
    update: { role: "OWNER" },
    create: {
      communityId: community.id,
      userId: organizerId,
      role: "OWNER",
    },
  });

  console.log("TECHIEE_READY", JSON.stringify({
    communityId: community.id,
    slug: community.slug,
    organizerId,
    email,
    password,
  }));
  process.exit(0);
})();
