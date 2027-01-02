// Seeds 10 realistic posts (announcements, discussions, questions, polls, resources, event promo) into Techiee.
// Run: npx tsx prisma/seedTechieePosts.ts
import "dotenv/config";
import { prisma } from "../src/lib/prisma";

(async () => {
  const community = await prisma.community.findUnique({
    where: { slug: "techiee" },
    select: { id: true, creatorId: true },
  });
  if (!community) throw new Error("Techiee community not found");

  const existingCount = await prisma.communityPost.count({
    where: { communityId: community.id },
  });
  if (existingCount >= 10) {
    console.log(`Techiee already has ${existingCount} posts.`);
    process.exit(0);
  }

  const showdownn = await prisma.event.findUnique({
    where: { slug: "showdownn-2027-nit-durgapur" },
    select: { id: true },
  });

  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000);

  const posts: Array<{
    type: "ANNOUNCEMENT" | "DISCUSSION" | "QUESTION" | "POLL" | "RESOURCE" | "EVENT_PROMOTION";
    title: string;
    content: string;
    isPinned?: boolean;
    resourceUrl?: string;
    linkedEventId?: string;
    pollOptions?: string[];
    createdAt: Date;
    comments?: string[];
  }> = [
    {
      type: "ANNOUNCEMENT",
      isPinned: true,
      title: "Welcome to Techiee 2027 — Build, Ship & Collaborate",
      content:
        "Welcome to Techiee! This space is built for college developers, AI builders, designers, and hackathon teams across India.\n\nUse the feed to find teammates, share weekend builds, ask architecture questions, and stay updated on upcoming national hackathons.",
      createdAt: hoursAgo(48),
      comments: [
        "Excited to be here! Looking forward to teaming up for January hackathons.",
      ],
    },
    {
      type: "EVENT_PROMOTION",
      title: "Showdownn 2027 (NIT Durgapur) — FinTech & Logistics Hackathon",
      content:
        "Registration is free for 2–4 member teams! Submit your initial PPT and prototype for the online idea round before 5 January 2027. Shortlisted teams head to NIT Durgapur for the offline finale.",
      linkedEventId: showdownn?.id,
      createdAt: hoursAgo(40),
    },
    {
      type: "POLL",
      title: "Which live hands-on session should Techiee host first?",
      content:
        "Vote on the topic you want our community mentors to cover in our first 90-minute live build session this month.",
      pollOptions: [
        "Next.js + AI Agents from scratch",
        "System Design for Hackathons",
        "PostgreSQL & Prisma Performance",
        "Open Source & GSoC Prep",
      ],
      createdAt: hoursAgo(34),
    },
    {
      type: "DISCUSSION",
      title: "What is your go-to hackathon tech stack in 2027?",
      content:
        "When you only have 24–36 hours to go from idea to working demo, speed and reliability matter more than anything. Are you shipping with Next.js + Postgres, FastAPI + React, or something else?",
      createdAt: hoursAgo(28),
      comments: [
        "Next.js App Router + Prisma + Neon Postgres lets us ship auth, DB, and UI in under 3 hours.",
        "FastAPI for ML/AI endpoints + Next.js frontend is our fastest combo for AI tracks.",
      ],
    },
    {
      type: "QUESTION",
      title: "How do you scope a 24-hour hackathon MVP without over-engineering?",
      content:
        "Our team always spends too much time setting up auth and edge cases and runs out of time before polishing the core demo. How do winning teams structure their first 4 hours?",
      createdAt: hoursAgo(22),
      comments: [
        "Lock the 1 core user journey in hour 1, stub secondary screens, and deploy early so there are no last-minute surprises.",
      ],
    },
    {
      type: "RESOURCE",
      title: "2027 Full-Stack & AI Engineering Roadmap for Student Builders",
      content:
        "A practical, project-first guide covering TypeScript, relational databases, REST/RPC design, LLM tool-calling, and deploying production apps without getting stuck in tutorial hell.",
      resourceUrl: "https://roadmap.sh/full-stack",
      createdAt: hoursAgo(18),
    },
    {
      type: "DISCUSSION",
      title: "Weekend Build Thread: Drop what you are shipping this week",
      content:
        "Working on a side project, Chrome extension, SaaS idea, or hackathon prototype? Share a quick 2-line summary and what feedback you need from other builders.",
      createdAt: hoursAgo(14),
    },
    {
      type: "POLL",
      title: "Best slot for weekly Techiee demo & code review nights?",
      content:
        "We want to run a 45-minute casual demo night where members show live projects and get feedback.",
      pollOptions: [
        "Saturday 7:00 PM IST",
        "Sunday 11:00 AM IST",
        "Wednesday 9:00 PM IST",
      ],
      createdAt: hoursAgo(10),
    },
    {
      type: "QUESTION",
      title: "Looking for 1 Backend / ML teammate for FinTech track",
      content:
        "We are a team of 2 (Frontend + UI/UX) from Mumbai building a recurring-mandate & subscription-trap firewall prototype. Looking for someone comfortable with Python or Node APIs.",
      createdAt: hoursAgo(5),
    },
    {
      type: "RESOURCE",
      title: "Student Developer Pack & Free Cloud Credits Checklist",
      content:
        "Make sure you activate your .edu / college ID benefits before your next hackathon — includes free domains, cloud credits, database tiers, and AI API credits.",
      resourceUrl: "https://education.github.com/pack",
      createdAt: hoursAgo(2),
    },
  ];

  for (const p of posts) {
    const created = await prisma.communityPost.create({
      data: {
        communityId: community.id,
        authorId: community.creatorId,
        type: p.type,
        title: p.title,
        content: p.content,
        isPinned: p.isPinned ?? false,
        resourceUrl: p.resourceUrl ?? null,
        linkedEventId: p.linkedEventId ?? null,
        commentCount: p.comments?.length ?? 0,
        createdAt: p.createdAt,
        updatedAt: p.createdAt,
      },
    });

    if (p.pollOptions && p.pollOptions.length >= 2) {
      await prisma.communityPoll.create({
        data: {
          postId: created.id,
          question: p.title,
          options: {
            create: p.pollOptions.map((text, idx) => ({
              text,
              sortOrder: idx,
            })),
          },
        },
      });
    }

    if (p.comments && p.comments.length > 0) {
      for (const body of p.comments) {
        await prisma.communityComment.create({
          data: {
            postId: created.id,
            authorId: community.creatorId,
            content: body,
          },
        });
      }
    }
  }

  const totalPosts = await prisma.communityPost.count({
    where: { communityId: community.id },
  });

  await prisma.community.update({
    where: { id: community.id },
    data: {
      postCount: totalPosts,
      lastActivityAt: new Date(),
    },
  });

  console.log(`Seeded ${posts.length} posts into Techiee (total: ${totalPosts}).`);
  process.exit(0);
})();
