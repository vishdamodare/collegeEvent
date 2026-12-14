import {
  Bot,
  BrainCircuit,
  Code2,
  Cpu,
  Drama,
  Flame,
  Gamepad2,
  Music,
  Tag,
  TrendingUp,
  Trophy,
} from "lucide-react";

const CATEGORY_ICONS = {
  hackathons: Code2,
  hackathon: Code2,
  sports: Trophy,
  technical: Cpu,
  music: Music,
  dance: Flame,
  gaming: Gamepad2,
  startup: TrendingUp,
  robotics: Bot,
  ai: BrainCircuit,
  cultural: Drama,
} as const;

export function CategoryIcon({ slug, className = "w-4 h-4" }: { slug: string; className?: string }) {
  const Icon = CATEGORY_ICONS[slug as keyof typeof CATEGORY_ICONS] ?? Tag;
  return <Icon className={className} aria-hidden="true" />;
}
