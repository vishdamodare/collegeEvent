import type { Metadata } from "next";

// Private, one-off link: never indexed
export const metadata: Metadata = { title: "Team invitation — CollegeEvent", robots: { index: false, follow: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
