import LorryHireModel from "@/models/LorryHire";
import { getCompanyPdfSourceUpdatedAt, warmPdf, type PdfKind } from "@/lib/pdf-cache";

const LORRY_HIRE_PDF_TEMPLATE_VERSION = "4";

/**
 * Stored lorry-hire contract PDFs (see src/lib/pdf-cache.ts). A contract has a
 * single printable layout, so only the "default" variant is ever stored.
 * Server-only.
 */
export const LORRY_HIRE_PDF: PdfKind = {
  label: "Lorry hire contract",
  model: LorryHireModel,
  folder: "lorry-hire-pdf",
  sheetPath: (id) => `/admin/lhc/${encodeURIComponent(id)}`,
  getSourceUpdatedAt: (documentUpdatedAt, companyId) =>
    getCompanyPdfSourceUpdatedAt(documentUpdatedAt, companyId, LORRY_HIRE_PDF_TEMPLATE_VERSION),
};

export const warmLorryHirePdf = (opts: Parameters<typeof warmPdf>[1]) => warmPdf(LORRY_HIRE_PDF, opts);
