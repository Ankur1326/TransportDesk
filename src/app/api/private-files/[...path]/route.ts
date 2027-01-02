import { NextResponse, type NextRequest } from "next/server";
import { authenticatedAssetUrl } from "@/lib/cloudinary";
import { requireCompany } from "@/lib/company-scope";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ path: string[] }> };

function lrPdfFallbackUrl(publicId: string, requestUrl: string): URL | null {
  const match = publicId.match(/^lr-pdf\/[^/]+\/([a-f\d]{24})-(.+)\.pdf$/i);
  if (!match) return null;

  const [, id, variant] = match;
  const terms = variant.endsWith("-no-terms") ? "0" : "1";
  const variantKey = variant.replace(/-(?:terms|no-terms)$/, "");
  const copies = variantKey === "default" ? "" : variantKey === "all" ? "all" : variantKey.replaceAll("_", ",");
  const params = new URLSearchParams({ terms });
  if (copies) params.set("copies", copies);
  params.set("regenerate", "1");

  return new URL(`/api/admin/consignments/${id}/pdf?${params}`, requestUrl);
}

export async function GET(request: NextRequest, { params }: Ctx) {
  const auth = await requireCompany();
  if (!auth.ok) return auth.response;

  const { path } = await params;
  const publicId = path.join("/");
  const resourceType = request.nextUrl.searchParams.get("type") === "raw" ? "raw" : "image";
  const allowedPrefixes = [`lr-pod/${auth.companyId}/`, `fleet/${auth.companyId}/`, `lr-pdf/${auth.companyId}/`, `bill-pdf/${auth.companyId}/`, `lorry-hire-pdf/${auth.companyId}/`];
  if (!allowedPrefixes.some((prefix) => publicId.startsWith(prefix))) {
    return NextResponse.json({ success: false, message: "File not found." }, { status: 404 });
  }

  try {
    const upstream = await fetch(authenticatedAssetUrl(publicId, resourceType), { cache: "no-store" });
    if (!upstream.ok) {
      const fallback = lrPdfFallbackUrl(publicId, request.url);
      if (fallback) return NextResponse.redirect(fallback, 307);
      return NextResponse.json({ success: false, message: "File not found." }, { status: 404 });
    }
    const body = Buffer.from(await upstream.arrayBuffer());
    // Raw assets may come back as octet-stream, which downloads instead of opening.
    const contentType = publicId.endsWith(".pdf")
      ? "application/pdf"
      : upstream.headers.get("content-type") || "application/octet-stream";
    return new NextResponse(new Uint8Array(body), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `inline; filename="${publicId.split("/").pop() || "file"}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Private file proxy failed:", error);
    return NextResponse.json({ success: false, message: "Couldn't open this file." }, { status: 502 });
  }
}
