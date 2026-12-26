import { openStoredPdf, type PdfCacheItem } from "@/lib/pdf-url";

/** Relative URL of a freight bill's PDF, e.g. `/api/admin/bills/<id>/pdf`. */
export const billPdfPath = (id: string, opts?: { download?: boolean }) =>
  `/api/admin/bills/${encodeURIComponent(id)}/pdf${opts?.download ? "?download=1" : ""}`;

/** Opens via the API so it can validate the PDF against the latest company settings. */
export const openBillPdf = (bill: PdfCacheItem) =>
  openStoredPdf({ ...bill, pdfCache: null }, { routePath: billPdfPath(bill._id), label: "bill" });
