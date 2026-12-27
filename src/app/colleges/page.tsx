import { unstable_cache } from "next/cache";
import { Building2 } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CollegesStackGrid } from "@/components/colleges/CollegesStackGrid";
import { SectionFestiveMark } from "@/components/shared/FestiveOrnaments";
import { getDynamicColleges } from "@/actions/events";

export const revalidate = 3600;

const cacheKey = process.env.VERCEL_GIT_COMMIT_SHA ?? "dev";
const getCachedColleges = unstable_cache(getDynamicColleges, ["colleges-dir", cacheKey], {
  revalidate: 3600,
});

export default async function CollegesDirectoryPage() {
  const collegesList = await getCachedColleges();

  return (
    <div className="min-h-screen text-text-main flex flex-col font-archivo selection:bg-[var(--color-lime)] selection:text-white">
      <Navbar />

      <main className="w-full min-w-0 flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-[100px] sm:pt-32 pb-16 space-y-8 sm:space-y-12">
        {/* Header */}
        <div className="text-center space-y-3 max-w-3xl mx-auto">
          <h1 className="text-3xl sm:text-5xl font-anton uppercase tracking-wider text-text-main">
            Host Colleges &amp; Institutions
            <SectionFestiveMark />
          </h1>
          <p className="text-base text-text-muted leading-relaxed">
            Explore participating campuses and their upcoming fests, hackathons, and competitions.
          </p>
        </div>

        {/* Colleges Grid */}
        {collegesList.length === 0 ? (
          <div className="py-24 text-center text-text-faint space-y-3 rounded-3xl border border-border bg-card">
            <Building2 className="w-12 h-12 mx-auto text-text-faint" />
            <p className="text-base font-bold uppercase tracking-wider">No partner colleges registered yet</p>
            <p className="text-sm text-text-faint">Check back soon as new host colleges join the platform!</p>
          </div>
        ) : (
          <CollegesStackGrid colleges={collegesList} />
        )}
      </main>

      <Footer />
    </div>
  );
}
