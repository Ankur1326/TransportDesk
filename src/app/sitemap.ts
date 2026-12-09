import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-url";

/** Public marketing pages only. Dashboard, print and API routes are private. */
const PUBLIC_PATHS = [
  { path: "/", priority: 1 },
  { path: "/features", priority: 0.8 },
  { path: "/about", priority: 0.5 },
  { path: "/contact", priority: 0.5 },
  { path: "/sign-up", priority: 0.6 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl().origin;
  return PUBLIC_PATHS.map(({ path, priority }) => ({
    url: `${base}${path === "/" ? "" : path}`,
    changeFrequency: "monthly",
    priority,
  }));
}
