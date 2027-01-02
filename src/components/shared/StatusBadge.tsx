import { cn } from "@/utils/cn";

const statusConfig: Record<string, { label: string; className: string }> = {
  DRAFT: { label: "Draft", className: "bg-zinc-500/15 text-zinc-400 [[data-theme=light]_&]:text-zinc-600 border-zinc-500/25" },
  PUBLISHED: { label: "Open", className: "bg-emerald-500/15 text-emerald-400 [[data-theme=light]_&]:text-emerald-700 border-emerald-500/25" },
  ONGOING: { label: "Ongoing", className: "bg-emerald-500/20 text-emerald-300 [[data-theme=light]_&]:bg-emerald-100 [[data-theme=light]_&]:text-emerald-800 border-emerald-500/35" },
  COMPLETED: { label: "EVENT ENDED", className: "bg-zinc-500/20 text-zinc-300 [[data-theme=light]_&]:bg-zinc-200 [[data-theme=light]_&]:text-zinc-700 border-zinc-500/30" },
  EXPIRED: { label: "EVENT ENDED", className: "bg-zinc-500/20 text-zinc-300 [[data-theme=light]_&]:bg-zinc-200 [[data-theme=light]_&]:text-zinc-700 border-zinc-500/30" },
  CANCELLED: { label: "Cancelled", className: "bg-red-500/15 text-red-400 [[data-theme=light]_&]:text-red-700 border-red-500/25" },
  ARCHIVED: { label: "EVENT ENDED", className: "bg-zinc-500/20 text-zinc-300 [[data-theme=light]_&]:bg-zinc-200 [[data-theme=light]_&]:text-zinc-700 border-zinc-500/30" },
};

interface StatusBadgeProps {
  status: string;
  size?: "sm" | "md";
  className?: string;
}

export function StatusBadge({ status, size = "sm", className }: StatusBadgeProps) {
  const config = statusConfig[status] ?? { label: status, className: "bg-card text-text-faint border-border" };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-medium",
        size === "sm" ? "px-2.5 py-0.5 text-[11px]" : "px-3 py-1 text-xs",
        config.className,
        className
      )}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
      {config.label}
    </span>
  );
}
