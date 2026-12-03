import { Big_Shoulders, Public_Sans } from "next/font/google";

// Fonts for this microsite only: a condensed varsity-poster display face and a plain, readable text face
const display = Big_Shoulders({ subsets: ["latin"], weight: ["700", "800", "900"], variable: "--font-tt-display", display: "swap" });
const body = Public_Sans({ subsets: ["latin"], variable: "--font-tt-body", display: "swap" });

export default function TechithonLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${display.variable} ${body.variable}`}>
      <style>{`
        .tt{font-family:var(--font-tt-body),system-ui,sans-serif}
        .tt-display{font-family:var(--font-tt-display),"Arial Narrow",Impact,sans-serif;letter-spacing:-0.005em}
      `}</style>
      {children}
    </div>
  );
}
