import { NextResponse } from "next/server";

import dbConnect from "@/lib/db";
import CompanySettings from "@/models/CompanySettings";
import ConsignmentModel from "@/models/Consignment";
import { companyFilter, requireCompany } from "@/lib/company-scope";

export const dynamic = "force-dynamic";

/**
 * GET /api/consignments/next-number
 *
 * Looks at every consignment already saved, finds the highest purely-numeric
 * consignment number, and returns one more than that. If nothing exists yet
 * (or nothing meets the starting number), returns 1.
 *
 * This is the single source of truth for numbering — every "new consignment"
 * screen should ask this endpoint rather than guessing locally, so numbers
 * stay sequential across users/devices/browsers.
 */
export async function GET() {
  try {
    const auth = await requireCompany();
    if (!auth.ok) return auth.response;
    const companyId = auth.companyId;

    await dbConnect();
    const companySettings = await CompanySettings.findOne({ ownerId: companyId })
      .select("consignmentStartNumber")
      .lean();
    const startNumber = companySettings?.consignmentStartNumber ?? 1;

    const consignments = await ConsignmentModel.find({
      consignmentNumber: { $regex: /^\d+$/ },
      ...companyFilter(companyId),
    })
      .select("consignmentNumber")
      .lean();

    const highest = consignments.reduce<number | null>((currentHighest, consignment) => {
      const parsed = Number(consignment.consignmentNumber);
      if (!Number.isSafeInteger(parsed) || parsed < 1) return currentHighest;
      return currentHighest === null ? parsed : Math.max(currentHighest, parsed);
    }, null);
    const nextNumber = Math.max(startNumber, highest !== null ? highest + 1 : startNumber);

    const response = NextResponse.json(
      {
        success: true,
        message: "Next consignment number fetched successfully",
        data: { nextNumber: String(nextNumber) },
      },
      { status: 200 }
    );
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate");
    response.headers.set("Pragma", "no-cache");
    return response;
  } catch (error) {
    console.log("Error while computing next consignment number: ", error);
    return NextResponse.json(
      { success: false, message: "Error fetching next consignment number" },
      { status: 500 }
    );
  }
}