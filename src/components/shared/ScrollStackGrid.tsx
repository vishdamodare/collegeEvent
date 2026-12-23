"use client";

import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";

interface CardRange {
  stickyTop: number;
  lockY: number;
  nextLockY: number;
  buryY: number;
}

interface StackedMobileCardProps {
  index: number;
  total: number;
  range?: CardRange;
  scrollY: MotionValue<number>;
  children: ReactNode;
}

function StackedMobileCard({ index, total, range, scrollY, children }: StackedMobileCardProps) {
  const reduce = useReducedMotion();
  const isLast = index >= total - 1;
  const keepTailVisible = index >= total - 3;

  const stickyTop = range?.stickyTop ?? 76 + Math.min(index, 3) * 8;
  const lockY = range?.lockY ?? index * 360;
  const nextLockY = range?.nextLockY ?? lockY + 340;
  const buryY = range?.buryY ?? nextLockY + 600;

  const buryStartY = Math.max(nextLockY + 120, Math.round((nextLockY + buryY) * 0.5));
  const inputRange: [number, number, number, number] = [lockY, nextLockY, buryStartY, Math.max(buryStartY + 80, buryY)];
  const scale = useTransform(
    scrollY,
    inputRange,
    isLast ? [1, 1, 1, 1] : [1, 0.955, 0.92, 0.9],
  );
  const y = useTransform(
    scrollY,
    inputRange,
    isLast ? [0, 0, 0, 0] : [0, -4, -8, -10],
  );
  // Keep every exposed card 100% opaque so earlier cards never bleed through;
  // fade out only after two newer cards have covered its body.
  const opacity = useTransform(
    scrollY,
    inputRange,
    isLast || keepTailVisible ? [1, 1, 1, 1] : [1, 1, 1, 0],
  );

  return (
    <div
      data-stack-card
      className="sticky pb-5"
      style={{
        top: `${stickyTop}px`,
        zIndex: index + 1,
      }}
    >
      <motion.div
        style={
          reduce || !range || isLast
            ? undefined
            : { scale, y, opacity, transformOrigin: "50% 0%" }
        }
        className="relative rounded-2xl bg-[var(--color-bg-elevated)] shadow-[0_14px_34px_-14px_rgba(0,0,0,0.35)]"
      >
        {children}
      </motion.div>
    </div>
  );
}

interface ScrollStackGridProps<T> {
  items: T[];
  keyFor: (item: T) => string;
  renderCard: (item: T, index: number) => ReactNode;
}

/**
 * Continuous scroll-collecting card stack on mobile (< md) and staggered spring grid on tablet/desktop (md+).
 * Measures exact per-card flow offsets so every card scales and tucks cleanly as the next card slides over it.
 */
export function ScrollStackGrid<T>({ items, keyFor, renderCard }: ScrollStackGridProps<T>) {
  const reduce = useReducedMotion();
  const stackRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();
  const [ranges, setRanges] = useState<CardRange[]>([]);

  const itemsKey = useMemo(() => items.map(keyFor).join("|"), [items, keyFor]);

  useLayoutEffect(() => {
    const stackEl = stackRef.current;
    if (!stackEl) return;

    const measure = () => {
      const children = stackEl.querySelectorAll<HTMLElement>(":scope > [data-stack-card]");
      if (children.length === 0) return;

      const stackTop = stackEl.getBoundingClientRect().top + window.scrollY;
      let y = stackTop;
      const next: CardRange[] = [];

      for (let i = 0; i < children.length; i++) {
        const h = Math.max(200, children[i].offsetHeight);
        const stickyTop = 76 + Math.min(i, 3) * 8;
        const nextStickyTop = 76 + Math.min(i + 1, 3) * 8;
        const lockY = Math.max(0, y - stickyTop);
        const nextY = y + h;
        const nextLockY = Math.max(lockY + 40, nextY - nextStickyTop);
        const buryY = Math.max(nextLockY + 80, lockY + h * 2.6);
        next.push({ stickyTop, lockY, nextLockY, buryY });
        y = nextY;
      }

      setRanges(next);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stackEl);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [itemsKey]);

  return (
    <>
      {/* Mobile: Continuous Scroll-Collecting Card Stack */}
      <div ref={stackRef} className="md:hidden relative pb-10">
        {items.map((item, index) => (
          <StackedMobileCard
            key={keyFor(item)}
            index={index}
            total={items.length}
            range={ranges[index]}
            scrollY={scrollY}
          >
            {renderCard(item, index)}
          </StackedMobileCard>
        ))}
      </div>

      {/* Tablet / Desktop Grid */}
      <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
        {items.map((item, index) => (
          <motion.div
            key={keyFor(item)}
            initial={reduce ? false : { opacity: 0, y: 18, scale: 0.98 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.04, margin: "0px 0px 80px 0px" }}
            transition={{
              type: "spring",
              stiffness: 360,
              damping: 30,
              delay: reduce ? 0 : (index % 3) * 0.04,
            }}
            className="h-full"
          >
            {renderCard(item, index)}
          </motion.div>
        ))}
      </div>
    </>
  );
}
