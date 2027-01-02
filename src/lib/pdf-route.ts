import { after, NextResponse, type NextRequest } from "next/server";

import { ChromiumUnavailableError, SheetLoadError } from "@/lib/lr-pdf";
import { authenticatedAssetUrl } from "@/lib/cloudinary";
import { buildAndStorePdf, pdfRenderBaseUrl, type PdfKind } from "@/lib/pdf-cache";
import { freshPdfUrl, type PdfCacheEntry } from "@/lib/pdf-url";

export const pdfFail = (message: string, status: number) =>
  NextResponse.json({ success: false, message }, { status });

/** `LR-123/45` -> `LR-123_45` — safe inside a Content-Disposition filename. */
export const safePdfName = (value: unknown, fallback: string) =>
  String(value ?? fallback).replace(/[^\w.-]+/g, "_");

/**
 * Shared tail for PDF routes. The caller has checked access (company session or
 * bearer token), the document id and its cache fields. This serves a current
 * stored PDF or renders and stores one before streaming it.
 *
 * `download=1` sends an attachment instead of opening inline. If Chromium
 * can't start, redirects to the HTML sheet with a Print button instead.
 */
export async function servePdf(
  request: NextRequest,
  kind: PdfKind,
  opts: {
    id: string;
    companyId: string;
    doc: { updatedAt?: unknown; pdfCache?: Record<string, PdfCacheEntry> | null };
    variant: string;
    /** Query string for the sheet page, without "?" ("" for none). */
    sheetQuery: string;
    /** Download file name without ".pdf". */
    fileName: string;
    /** Ignore a stale stored copy and regenerate it. */
    bypassCache?: boolean;
    /** Optional public sheet path for bearer-link PDFs. */
    sheetPath?: string;
    /** Keep public bearer URLs in the address bar instead of exposing cache URLs. */
    redirectCached?: boolean;
  }
): Promise<NextResponse> {
  const download = request.nextUrl.searchParams.get("download") === "1";

  try {
    // Already built and still current: send the browser straight to the stored file.
    if (!download && !opts.bypassCache) {
      const currentSourceUpdatedAt = kind.getSourceUpdatedAt
        ? await kind.getSourceUpdatedAt(
            opts.doc.updatedAt ? new Date(opts.doc.updatedAt as string | Date) : undefined,
            opts.companyId
          )
        : undefined;
      const stored = freshPdfUrl(opts.doc as never, opts.variant, currentSourceUpdatedAt);
      if (stored) {
        if (opts.redirectCached === false) {
          // Public-link visitors have no session, so read the file from Cloudinary directly.
          const publicId = opts.doc.pdfCache?.[opts.variant]?.publicId;
          const source = publicId && stored.startsWith("/") ? authenticatedAssetUrl(publicId, "raw") : stored;
          const response = await fetch(source, { cache: "no-store" });
          if (!response.ok) throw new Error(`Cached PDF request failed with HTTP ${response.status}.`);
          const pdf = Buffer.from(await response.arrayBuffer());
          return new NextResponse(new Uint8Array(pdf), {
            status: 200,
            headers: {
              "Content-Type": "application/pdf",
              "Content-Disposition": `inline; filename="${opts.fileName}.pdf"`,
              "Content-Length": String(pdf.length),
              "Cache-Control": "private, no-store",
            },
          });
        }
        return NextResponse.redirect(new URL(stored, request.url), 302);
      }
    }

    const buildOptions = {
      id: opts.id,
      defer: after,
      companyId: opts.companyId,
      variant: opts.variant,
      sheetQuery: opts.sheetQuery,
      sheetPath: opts.sheetPath,
      baseUrl: pdfRenderBaseUrl(request.nextUrl.origin),
      cookieHeader: request.headers.get("cookie") ?? "",
    };

    // Renders once, stores the PDF and records it, so the next open is instant.
    const pdf = await buildAndStorePdf(kind, buildOptions);

    return new NextResponse(new Uint8Array(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${opts.fileName}.pdf"`,
        "Content-Length": String(pdf.length),
        // Do not let browsers retain a response that can change after an edit.
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    if (error instanceof ChromiumUnavailableError) {
      console.error(`${kind.label} PDF: Chromium unavailable, using the HTML sheet instead.`, error.cause);
      const query = [opts.sheetQuery, "toolbar=1"].filter(Boolean).join("&");
      return NextResponse.redirect(new URL(`${opts.sheetPath ?? kind.sheetPath(opts.id)}?${query}`, request.url));
    }
    if (error instanceof SheetLoadError) {
      return pdfFail(error.message, error.status === 404 ? 404 : 502);
    }
    console.error(`${kind.label} PDF: couldn't serve the PDF`, error);
    return pdfFail("Couldn't generate the PDF. Please try again.", 500);
  }
}
