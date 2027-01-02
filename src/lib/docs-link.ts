import { createHmac } from "node:crypto";

/** 5-minute signed URL on the docs service, or null when it isn't configured. Server only. */
export function docsLink(path: string, opts?: { download?: boolean }): URL | null {
  const base = process.env.DOCS_URL;
  const secret = process.env.LINK_SECRET;
  if (!base || !secret) return null;

  const exp = Math.floor(Date.now() / 1000) + 300;
  const url = new URL(path, base);
  url.searchParams.set("exp", String(exp));
  url.searchParams.set("sig", createHmac("sha256", secret).update(`${path}:${exp}`).digest("hex"));
  if (opts?.download) url.searchParams.set("download", "1");
  return url;
}
