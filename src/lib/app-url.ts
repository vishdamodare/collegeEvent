const isLocalUrl = (u?: string) => !!u && /^https?:\/\/(localhost|127\.)/i.test(u.trim());

// Explicit env wins (except accidental localhost values inside a Vercel deployment);
// on Vercel fall back to the auto-set production domain so prod never links to localhost.
const explicitAppUrl =
  process.env.VERCEL && isLocalUrl(process.env.NEXT_PUBLIC_APP_URL) ? undefined : process.env.NEXT_PUBLIC_APP_URL;
const explicitAuthUrl =
  process.env.VERCEL && isLocalUrl(process.env.BETTER_AUTH_URL) ? undefined : process.env.BETTER_AUTH_URL;

const raw =
  explicitAppUrl ||
  explicitAuthUrl ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  "http://localhost:3000";

// Tolerate a value typed without its scheme ("collegeevent.in", "localhost:3001") or with a trailing slash,
// since emails and PDFs build absolute links and image URLs from this.
export const appUrl = (/^https?:\/\//i.test(raw) ? raw : `${/^localhost|^127\./.test(raw) ? "http" : "https"}://${raw}`).replace(/\/+$/, "");
