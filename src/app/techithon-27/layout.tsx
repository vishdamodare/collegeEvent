import { Anybody, Instrument_Sans } from "next/font/google";

// Fonts for this microsite only. Anybody is a variable face with width and weight axes, so the headline can stretch and thicken.
const display = Anybody({ subsets: ["latin"], axes: ["wdth"], variable: "--font-tt-display", display: "swap" });
const body = Instrument_Sans({ subsets: ["latin"], variable: "--font-tt-body", display: "swap" });

export default function TechithonLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${display.variable} ${body.variable}`}>
      <style>{`
        .tt{font-family:var(--font-tt-body),system-ui,sans-serif}
        .tt-display{font-family:var(--font-tt-display),"Arial Narrow",Impact,sans-serif;font-variation-settings:"wdth" 100,"wght" 800;letter-spacing:-0.01em}
        .tt-wide{font-variation-settings:"wdth" 108,"wght" 850}
        .tt-tight{font-variation-settings:"wdth" 62,"wght" 900}
      `}</style>
      {children}
    </div>
  );
}
