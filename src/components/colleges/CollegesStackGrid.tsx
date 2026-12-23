"use client";

import { CollegeCard, type College } from "@/components/home/TrendingColleges";
import { ScrollStackGrid } from "@/components/shared/ScrollStackGrid";

export function CollegesStackGrid({ colleges }: { colleges: College[] }) {
  return (
    <ScrollStackGrid
      items={colleges}
      keyFor={(college) => college.slug}
      renderCard={(college, i) => <CollegeCard college={college} priority={i < 3} eager={i < 12} />}
    />
  );
}
