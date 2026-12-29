import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { CAMPUSES, campusFor, slugify, type Campus } from "@/lib/campuses";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * The hand-curated campuses plus every registered college (College table) that has an APPROVED organizer, so a
 * self-registered college only goes public once a super admin approves it. Those get a default page + card that the organizer fills in from Admin > College Profile
 * (logo, hero photo, tagline, badges, colour; the "Official Address" is the location line).
 * Gated on the College table, not on free-typed organizer.college, so junk/demo names never get public URLs.
 */
export const allCampuses = cache(async (): Promise<Campus[]> => {
  const [colleges, orgs] = await Promise.all([
    prisma.college.findMany({ select: { name: true, isHidden: true } }),
    prisma.organizerProfile.findMany({ where: { verificationStatus: "APPROVED" }, select: { college: true, address: true }, orderBy: { updatedAt: "desc" } }),
  ]);
  const hiddenSlugs = new Set<string>();
  const hiddenNames = new Set<string>();
  for (const c of colleges) {
    if (c.isHidden) {
      hiddenNames.add(c.name.trim().toLowerCase());
      const staticMatch = campusFor(c.name);
      if (staticMatch) hiddenSlugs.add(staticMatch.slug);
      const s = slugify(c.name);
      if (s) hiddenSlugs.add(s);
    }
  }

  const visibleBase = CAMPUSES.filter(
    (c) => !hiddenSlugs.has(c.slug) && !hiddenNames.has(c.name.trim().toLowerCase()),
  );

  const extra: Campus[] = [];
  for (const { name, isHidden } of colleges) {
    if (isHidden) continue;
    const n = name.trim();
    const slug = slugify(n);
    if (!slug || campusFor(n) || CAMPUSES.some((c) => c.slug === slug)) continue;
    const mine = orgs.filter((o) => o.college.trim().toLowerCase() === n.toLowerCase());
    if (!mine.length) continue;
    extra.push({
      slug,
      name: n,
      short: n.split(/\s+/)[0],
      area: mine.find((o) => o.address)?.address ?? "",
      city: "",
      state: "",
      match: new RegExp(`^\\s*${esc(n)}\\s*$`, "i"),
    });
  }
  return [...visibleBase, ...extra];
});
