import { openStoredPdf, type PdfCacheItem } from "@/lib/pdf-url";

/** Relative URL of a freight bill's PDF, e.g. `/api/admin/bills/<id>/pdf`. */
export const billPdfPath = (id: string, opts?: { download?: boolean }) =>
  `/api/admin/bills/${encodeURIComponent(id)}/pdf${opts?.download ? "?download=1" : ""}`;

/** Opens the live HTML sheet, so it always matches the latest company settings. */
export const openBillPdf = (bill: PdfCacheItem) =>
  openStoredPdf({ ...bill, pdfCache: null }, { viewPath: `/admin/bill/${encodeURIComponent(bill._id)}?toolbar=1` });
