import { lrPdfPath } from "@/lib/lr-copies";
import { openRoutePdf, type PdfCacheItem } from "@/lib/pdf-url";

export { freshPdfUrl, type PdfCacheEntry } from "@/lib/pdf-url";

/** Opens an LR's PDF in a new tab — instant when a current stored copy exists (see openStoredPdf). */
export function openLrPdf(
  item: PdfCacheItem,
  opts?: { copies?: string | readonly string[]; includeTerms?: boolean }
): void {
  const copies = opts?.copies ?? "all";
  const includeTerms = opts?.includeTerms ?? true;
  openRoutePdf(
    lrPdfPath(item._id, copies as never, { includeTerms }),
    `LR ${item._id}`
  );
}
