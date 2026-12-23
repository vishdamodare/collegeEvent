"use client";

import { useIsOffline } from "@/lib/use-is-offline";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const offline = useIsOffline();

  return (
    <html lang="en-IN">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          background: "#0B0B08",
          color: "#F5F3EA",
        }}
      >
        <main
          style={{
            width: "100%",
            maxWidth: 440,
            borderRadius: 28,
            border: "1px solid rgba(245, 243, 234, 0.16)",
            background: "rgba(245, 243, 234, 0.05)",
            padding: "36px 28px",
            textAlign: "center",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "#D7FF3D",
            }}
          >
            {offline ? "No Internet Connection" : "CollegeEvent"}
          </p>
          <h1 style={{ margin: "14px 0 10px", fontSize: 26, fontWeight: 700 }}>
            {offline ? "Your internet is off" : "Something went wrong"}
          </h1>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "#C9C7BA" }}>
            {offline
              ? "Reconnect to Wi-Fi or mobile data and click Try again."
              : "An unexpected error occurred while loading CollegeEvent."}
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              marginTop: 24,
              border: 0,
              borderRadius: 12,
              background: "#D7FF3D",
              color: "#0B0B08",
              fontSize: 14,
              fontWeight: 700,
              padding: "12px 24px",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
