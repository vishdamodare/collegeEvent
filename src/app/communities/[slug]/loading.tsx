import { Navbar } from "@/components/layout/Navbar";

export default function CommunityLoading() {
  return (
    <main className="min-h-screen bg-[var(--color-background)] text-[var(--color-text-main)]">
      <Navbar />
      <div className="max-w-[1160px] mx-auto px-4 sm:px-6 pt-24 sm:pt-28 pb-24 space-y-6 animate-pulse">
        <div className="h-44 sm:h-64 md:h-72 lg:h-80 w-full rounded-2xl sm:rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)]" />
        <div className="flex items-end justify-between -mt-10 sm:-mt-12 px-2">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl sm:rounded-3xl bg-[var(--color-bg-elevated)] border-4 border-[var(--color-background)]" />
          <div className="flex gap-2">
            <div className="h-9 w-24 rounded-full bg-[var(--color-card)]" />
            <div className="h-9 w-20 rounded-full bg-[var(--color-card)]" />
          </div>
        </div>
        <div className="space-y-3">
          <div className="h-8 w-48 rounded-xl bg-[var(--color-card)]" />
          <div className="h-4 w-80 max-w-full rounded-lg bg-[var(--color-card)]" />
          <div className="h-4 w-full max-w-2xl rounded-lg bg-[var(--color-card)]" />
        </div>
        <div className="h-11 border-b border-[var(--color-border)]" />
        <div className="max-w-[700px] space-y-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-44 rounded-3xl bg-[var(--color-card)] border border-[var(--color-border)]"
            />
          ))}
        </div>
      </div>
    </main>
  );
}
