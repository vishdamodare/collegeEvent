/**
 * Headline whose letters rise into place once on load, then lift when hovered.
 * Only transform and opacity animate (no font or layout changes), so it stays smooth next to the 3D scene.
 * The keyframes live in the site's style block (.tt-rise); reduced motion turns them off there.
 */
export function ElasticTitle({ text, className = "" }: { text: string; className?: string }) {
  return (
    <span className={`tt-display whitespace-nowrap ${className}`} role="text" aria-label={text}>
      {text.split("").map((c, i) => (
        <span
          key={i}
          aria-hidden="true"
          className="tt-letter tt-rise inline-block"
          style={{ fontVariationSettings: '"wdth" 76, "wght" 800', "--i": i } as React.CSSProperties}
        >
          {c}
        </span>
      ))}
    </span>
  );
}
