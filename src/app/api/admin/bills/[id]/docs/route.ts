import { createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import dbConnect from "@/lib/db";
import FreightBillModel from "@/models/Bill";
import { companyFilter, requireCompany } from "@/lib/company-scope";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Checks ownership, then redirects to a 5-minute signed link on the docs service. */
export async function GET(request: NextRequest, { params }: Ctx) {
  const auth = await requireCompany();
  if (!auth.ok) return auth.response;

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ success: false, message: "Invalid bill id" }, { status: 400 });
  }

  await dbConnect();
  const owned = await FreightBillModel.exists({ _id: id, ...companyFilter(auth.companyId) });
  if (!owned) return NextResponse.json({ success: false, message: "Bill not found" }, { status: 404 });

  const docsUrl = process.env.DOCS_URL;
  const secret = process.env.LINK_SECRET;
  // Without the docs service configured, keep using the dashboard's own sheet.
  if (!docsUrl || !secret) {
    return NextResponse.redirect(new URL(`/admin/bill/${id}?toolbar=1`, request.url));
  }

  const path = `/i/${id}`;
  const exp = Math.floor(Date.now() / 1000) + 300;
  const url = new URL(path, docsUrl);
  url.searchParams.set("exp", String(exp));
  url.searchParams.set("sig", createHmac("sha256", secret).update(`${path}:${exp}`).digest("hex"));
  return NextResponse.redirect(url);
}
