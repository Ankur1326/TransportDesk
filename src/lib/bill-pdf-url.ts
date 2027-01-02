/** Relative URL of a freight bill's PDF, e.g. `/api/admin/bills/<id>/pdf`. */
export const billPdfPath = (id: string, opts?: { download?: boolean }) =>
  `/api/admin/bills/${encodeURIComponent(id)}/pdf${opts?.download ? "?download=1" : ""}`;

/** Opens a freight bill's PDF in a new tab (the API route sends it to the docs service). */
export const openBillPdf = (bill: { _id: string }) => {
  window.open(`/api/admin/bills/${encodeURIComponent(bill._id)}/docs`, "_blank", "noopener");
};
