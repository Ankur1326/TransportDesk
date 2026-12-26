import FreightBillModel from "@/models/Bill";
import CompanySettings from "@/models/CompanySettings";
import dbConnect from "@/lib/db";
import { warmPdf, type PdfKind } from "@/lib/pdf-cache";

const BILL_PDF_TEMPLATE_VERSION = "2";

/**
 * Stored freight-bill PDFs (see src/lib/pdf-cache.ts). A bill has a single
 * printable layout, so only the "default" variant is ever stored.
 */
export const BILL_PDF: PdfKind = {
  label: "Bill",
  model: FreightBillModel,
  folder: "bill-pdf",
  sheetPath: (id) => `/admin/bill/${encodeURIComponent(id)}`,
  getSourceUpdatedAt: async (billUpdatedAt, companyId) => {
    await dbConnect();
    const settings = await CompanySettings.findOne({ ownerId: companyId })
      .select("updatedAt")
      .lean();
    return [
      billUpdatedAt?.toISOString() ?? "",
      settings?.updatedAt?.toISOString() ?? "",
      BILL_PDF_TEMPLATE_VERSION,
    ].join(":");
  },
};

export const warmBillPdf = (opts: Parameters<typeof warmPdf>[1]) => warmPdf(BILL_PDF, opts);
