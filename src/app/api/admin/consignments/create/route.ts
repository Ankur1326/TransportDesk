import { after, NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";

import dbConnect from "@/lib/db";
import ConsignmentModel from "@/models/Consignment";
import { billingFormSchema } from "@/lib/validations/billing";
import { syncLegacyChargeFields } from "@/lib/charges";
import { companyFilter, requireCompanyProfile } from "@/lib/company-scope";
import { ensurePartyCustomers } from "@/lib/ensure-party-customers";
import { warmLrPdf } from "@/lib/lr-pdf-cache";
import { pdfRenderBaseUrl } from "@/lib/pdf-cache";

export const maxDuration = 60;

/**
 * POST /api/admin/consignments/create
 *
 * Body: BillingFormValues (validated with billingFormSchema).
 * Creates a consignment owned by the signed-in company with status "Booked".
 * Fails with 409 if that company already has the same consignment number.
 * A consignor / consignee that is not yet a saved customer is added to Customers.
 */
export async function POST(request: NextRequest) {
  const auth = await requireCompanyProfile();
  if (!auth.ok) return auth.response;

  await dbConnect();

  try {
    const body = await request.json();
    const parsed = billingFormSchema.parse(body);
    parsed.charges = syncLegacyChargeFields(parsed.charges);
    if (parsed.payment.type === "") parsed.payment.type = undefined;

    const existing = await ConsignmentModel.findOne({
      consignmentNumber: parsed.consignmentNumber,
      ...companyFilter(auth.companyId),
    })
      .select("_id")
      .lean();

    if (existing) {
      return NextResponse.json(
        { success: false, message: `A consignment with number ${parsed.consignmentNumber} already exists.` },
        { status: 409 }
      );
    }

    // New consignor / consignee that aren't customers yet are saved as customers automatically.
    await ensurePartyCustomers(parsed, auth.companyId, auth.userId);

    const now = new Date();
    const consignment = await ConsignmentModel.create({
      ...parsed,
      shipment: parsed.shipment
        ? { ...parsed.shipment, packing: parsed.shipment.packing || undefined }
        : undefined,
      // Server-controlled fields — never taken from the request body.
      companyId: auth.companyId,
      createdBy: auth.userId,
      status: "Booked",
      statusHistory: [{ status: "Booked", at: now, by: auth.userId, note: "" }],
    } as never);

    // Build the PDF in the background so the first "open" is already instant.
    const cookieHeader = request.headers.get("cookie") ?? "";
    const baseUrl = pdfRenderBaseUrl(request.nextUrl.origin);
    const lrId = String(consignment._id);
    after(() => warmLrPdf({ id: lrId, companyId: auth.companyId, baseUrl, cookieHeader }));

    return NextResponse.json(
      { success: true, message: "Consignment created successfully", data: consignment },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json(
        { success: false, message: "Validation failed", errors: error.flatten() },
        { status: 400 }
      );
    }

    // Unique-index race (companyId + consignmentNumber)
    if (typeof error === "object" && error !== null && (error as { code?: number }).code === 11000) {
      return NextResponse.json(
        { success: false, message: "A consignment with this number already exists." },
        { status: 409 }
      );
    }

    console.error("Error while creating consignment:", error);
    return NextResponse.json({ success: false, message: "Error creating consignment" }, { status: 500 });
  }
}
