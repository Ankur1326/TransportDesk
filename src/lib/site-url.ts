/**
 * Absolute origin of the deployed site, used for metadataBase, sitemap and robots.
 * Set NEXT_PUBLIC_SITE_URL in production (e.g. https://transportdesk.example).
 * Falls back to Vercel's production URL, then to localhost for development.
 */
export function getSiteUrl(): URL {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
    "http://localhost:3000";
  try {
    return new URL(raw);
  } catch {
    return new URL("http://localhost:3000");
  }
}
