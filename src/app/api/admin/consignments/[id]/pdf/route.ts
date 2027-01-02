import { createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import dbConnect from "@/lib/db";
import ConsignmentModel from "@/models/Consignment";
import { companyFilter, requireCompany } from "@/lib/company-scope";
import { parseCopies } from "@/lib/lr-copies";
import { LR_PDF, pdfVariantKey } from "@/lib/lr-pdf-cache";
import { pdfFail, safePdfName, servePdf } from "@/lib/pdf-route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Vercel: Chromium cold start + render. Ignored by self-hosted Node.
export const maxDuration = 60;

type Ctx = { params: Promise<{ id: string }> };

/**
 * GET /api/admin/consignments/:id/pdf[?copies=lorry,consignee,consignor,file|all][&download=1]
 *
 * Opens the cached LR PDF when available; otherwise renders and stores it on
 * demand so the browser's PDF viewer can display it directly.
 */
export async function GET(request: NextRequest, { params }: Ctx) {
  const auth = await requireCompany();
  if (!auth.ok) return auth.response;

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id))
    return pdfFail("Invalid consignment id", 400);

  const copiesParam = request.nextUrl.searchParams.get("copies");
  const parsed = parseCopies(copiesParam);
  if (!parsed.ok) return pdfFail(parsed.message, 400);
  const includeTerms = request.nextUrl.searchParams.get("terms") !== "0";

  // Ownership check up front: no Chromium launch for ids that aren't theirs.
  await dbConnect();
  const lr = await ConsignmentModel.findOne({
    _id: id,
    ...companyFilter(auth.companyId),
  })
    .select("consignmentNumber updatedAt pdfCache")
    .lean();
  if (!lr) return pdfFail("Consignment not found", 404);

  // Download and Print go to the docs service when it is configured
  const { DOCS_URL, LINK_SECRET } = process.env;
  if (DOCS_URL && LINK_SECRET) {
    const path = `/b/${id}`;
    const exp = Math.floor(Date.now() / 1000) + 300;
    const url = new URL(path, DOCS_URL);
    url.searchParams.set("exp", String(exp));
    url.searchParams.set("sig", createHmac("sha256", LINK_SECRET).update(`${path}:${exp}`).digest("hex"));
    url.searchParams.set("copy_type", copiesParam || "lorry,consignee");
    url.searchParams.set("terms", includeTerms ? "1" : "0");
    if (request.nextUrl.searchParams.get("download") === "1") url.searchParams.set("download", "1");
    return NextResponse.redirect(url);
  }

  const suffix =
    parsed.copies.length === 1
      ? `-${parsed.copies[0]}`
      : parsed.copies.length > 1
        ? "-all-copies"
        : "-bilty";
  const variant = `${pdfVariantKey(parsed.copies)}-${includeTerms ? "terms" : "no-terms"}`;

  return servePdf(request, LR_PDF, {
    id,
    companyId: auth.companyId,
    doc: lr as never,
    variant,
    bypassCache: request.nextUrl.searchParams.get("regenerate") === "1",
    sheetQuery: [
      copiesParam ? `copies=${encodeURIComponent(copiesParam)}` : "",
      `terms=${includeTerms ? "1" : "0"}`,
    ]
      .filter(Boolean)
      .join("&"),
    fileName: `LR-${safePdfName(lr.consignmentNumber, id)}${suffix}`,
  });
}
