import { lrPdfPath } from "@/lib/lr-copies";
import { openStoredPdf, type PdfCacheItem } from "@/lib/pdf-url";

export { freshPdfUrl, type PdfCacheEntry } from "@/lib/pdf-url";

/** Opens an LR's PDF in a new tab — instant when a current stored copy exists (see openStoredPdf). */
export function openLrPdf(
  item: PdfCacheItem,
  opts?: { copies?: string | readonly string[]; variant?: string }
): void {
  openStoredPdf(item, {
    // Same query (copies) as the PDF route, pointed at the HTML sheet.
    viewPath: lrPdfPath(item._id, opts?.copies as never)
      .replace(/^.*\/pdf/, `/admin/lr/${encodeURIComponent(item._id)}`)
      .replace(/(\?|$)/, "?toolbar=1&")
      .replace(/&$/, ""),
    variant: opts?.variant,
  });
}
