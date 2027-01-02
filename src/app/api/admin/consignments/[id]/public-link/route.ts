import { randomUUID } from "node:crypto";
import { after, NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import dbConnect from "@/lib/db";
import ConsignmentModel from "@/models/Consignment";
import { companyFilter, requireCompany } from "@/lib/company-scope";
import { parseCopies, publicLrPdfPath } from "@/lib/lr-copies";
import { buildAndStoreLrPdf, LR_PDF, pdfVariantKey } from "@/lib/lr-pdf-cache";
import { isCloudinaryConfigured } from "@/lib/cloudinary";
import { pdfRenderBaseUrl } from "@/lib/pdf-cache";
import { freshPdfUrl } from "@/lib/pdf-url";

export const runtime = "nodejs";
export const maxDuration = 60;

type Ctx = { params: Promise<{ id: string }> };

/** Create or reuse an unlisted public URL for one LR copy type. */
export async function POST(request: NextRequest, { params }: Ctx) {
  const auth = await requireCompany();
  if (!auth.ok) return auth.response;

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ success: false, message: "Invalid consignment id" }, { status: 400 });
  }

  const copyType = (request.nextUrl.searchParams.get("copy_type") ?? "transporter").trim().toLowerCase();
  const parsed = parseCopies(copyType);
  if (!parsed.ok) {
    return NextResponse.json({ success: false, message: parsed.message }, { status: 400 });
  }

  await dbConnect();
  const scope = { _id: id, ...companyFilter(auth.companyId) };
  const selection = "consignmentNumber updatedAt pdfCache +publicPdfToken";

  try {
    let lr = await ConsignmentModel.findOne(scope).select(selection).lean<{
      _id: mongoose.Types.ObjectId;
      consignmentNumber: string;
      updatedAt?: Date;
      pdfCache?: Record<string, { url: string; sourceUpdatedAt: string }>;
      publicPdfToken?: string;
    }>();

    if (!lr) {
      return NextResponse.json({ success: false, message: "Consignment not found" }, { status: 404 });
    }

    if (!lr.publicPdfToken) {
      lr = await ConsignmentModel.findOneAndUpdate(
        {
          ...scope,
          $or: [
            { publicPdfToken: { $exists: false } },
            { publicPdfToken: null },
            { publicPdfToken: "" },
          ],
        },
        { $set: { publicPdfToken: randomUUID() } },
        { new: true, timestamps: false }
      )
        .select(selection)
        .lean();

      if (!lr) {
        lr = await ConsignmentModel.findOne(scope).select(selection).lean();
      }
    }

    if (!lr?.publicPdfToken) {
      return NextResponse.json({ success: false, message: "Couldn't create a public LR link." }, { status: 500 });
    }

    const variant = pdfVariantKey(parsed.copies);
    const documentUpdatedAt = lr.updatedAt ? new Date(lr.updatedAt) : undefined;
    const sourceUpdatedAt = await LR_PDF.getSourceUpdatedAt?.(documentUpdatedAt, auth.companyId);
    const currentPdf = freshPdfUrl(lr, variant, sourceUpdatedAt);

    if (!process.env.DOCS_URL && !currentPdf && isCloudinaryConfigured()) {
      const cookieHeader = request.headers.get("cookie") ?? "";
      const baseUrl = pdfRenderBaseUrl(request.nextUrl.origin);
      const lrId = String(lr._id);
      const copiesParam = parsed.copies.join(",");
      after(async () => {
        try {
          await buildAndStoreLrPdf({
            id: lrId,
            companyId: auth.companyId,
            variant,
            baseUrl,
            cookieHeader,
            copiesParam,
          });
        } catch (error) {
          console.error("LR public-link PDF pre-build failed:", error);
        }
      });
    }

    const baseUrl = (process.env.DOCS_URL || process.env.NEXTAUTH_URL)?.trim().replace(/\/+$/, "") || request.nextUrl.origin;
    const url = new URL(publicLrPdfPath(lr.publicPdfToken, copyType), baseUrl);
    return NextResponse.json({ success: true, data: { url: url.toString() } });
  } catch (error) {
    console.error("Error creating public LR link:", error);
    return NextResponse.json({ success: false, message: "Couldn't create a public LR link." }, { status: 500 });
  }
}
