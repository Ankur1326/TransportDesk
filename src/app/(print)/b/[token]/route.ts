import { NextRequest } from "next/server";

import dbConnect from "@/lib/db";
import ConsignmentModel from "@/models/Consignment";
import { parseCopies } from "@/lib/lr-copies";
import { LR_PDF, pdfVariantKey } from "@/lib/lr-pdf-cache";
import { pdfFail, safePdfName, servePdf } from "@/lib/pdf-route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Ctx = { params: Promise<{ token: string }> };

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Public bearer-link endpoint: GET /b/:token?copy_type=transporter */
export async function GET(request: NextRequest, { params }: Ctx) {
  const { token } = await params;
  if (!UUID_V4.test(token)) return pdfFail("LR not found", 404);

  const copyType = request.nextUrl.searchParams.get("copy_type") ?? "transporter";
  const parsed = parseCopies(copyType);
  if (!parsed.ok) return pdfFail(parsed.message, 400);

  await dbConnect();
  const lr = await ConsignmentModel.findOne({ publicPdfToken: token })
    .select("consignmentNumber companyId updatedAt pdfCache")
    .lean();
  if (!lr || !lr.companyId) return pdfFail("LR not found", 404);

  const copiesParam = parsed.copies.join(",");
  const response = await servePdf(request, LR_PDF, {
    id: String(lr._id),
    companyId: lr.companyId,
    doc: lr,
    variant: pdfVariantKey(parsed.copies),
    sheetQuery: copiesParam ? `copies=${encodeURIComponent(copiesParam)}` : "",
    sheetPath: `/b/${encodeURIComponent(token)}/sheet`,
    fileName: `LR-${safePdfName(lr.consignmentNumber, String(lr._id))}`,
    redirectCached: false,
  });
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
