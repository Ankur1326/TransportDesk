/**
 * Which LR copies a PDF should contain.
 *
 *   ?copies=lorry,consignee,consignor,file   two copies share a page; the
 *                                             remaining copies use separate pages
 *   ?copies=all                              all four copies, in that order
 *   (no param)                               a single page with no copy label
 *
 * Keep this file free of server-only imports — the list page uses it too.
 */
export const LR_COPY_LABELS = {
  lorry: "LORRY COPY",
  consignee: "CONSIGNEE COPY",
  consignor: "CONSIGNOR COPY",
  transporter: "TRANSPORTER COPY",
  file: "FILE COPY",
} as const;

export type LrCopyKey = keyof typeof LR_COPY_LABELS;

/** Every copy of a consignment, in the order the Share dialog lists them. */
export const LR_STANDARD_COPIES: readonly LrCopyKey[] = ["lorry", "consignee", "consignor", "file"];

const ALIASES: Record<string, LrCopyKey> = {
  lorry: "lorry",
  driver: "lorry",
  consignee: "consignee",
  consignor: "consignor",
  consigner: "consignor",
  transporter: "transporter",
  file: "file",
  office: "file",
};

export type ParsedCopies =
  | { ok: true; copies: LrCopyKey[] }
  | { ok: false; message: string };

/** `copies` is the raw query-string value. An empty list means "one unlabelled copy". */
export function parseCopies(raw: string | null | undefined): ParsedCopies {
  const value = (raw ?? "").trim().toLowerCase();
  if (!value) return { ok: true, copies: [] };
  if (value === "all") return { ok: true, copies: [...LR_STANDARD_COPIES] };

  const copies: LrCopyKey[] = [];
  const unknown: string[] = [];
  for (const token of value.split(",").map((t) => t.trim()).filter(Boolean)) {
    const key = ALIASES[token];
    if (!key) unknown.push(token);
    else if (!copies.includes(key)) copies.push(key);
  }
  if (unknown.length > 0 || copies.length === 0) {
    return {
      ok: false,
      message: `Unknown copy type${unknown.length > 1 ? "s" : ""}: ${unknown.join(", ") || value}. Use lorry, consignee, consignor, transporter, file or all.`,
    };
  }
  return { ok: true, copies };
}

/** Relative URL of an LR's PDF, e.g. `/api/admin/consignments/<id>/pdf?copies=all`. */
export function lrPdfPath(
  id: string,
  copies?: string | readonly LrCopyKey[],
  opts?: { download?: boolean; includeTerms?: boolean }
): string {
  const base = `/api/admin/consignments/${encodeURIComponent(id)}/pdf`;
  const value = Array.isArray(copies) ? copies.join(",") : (copies as string | undefined);
  const params: string[] = [];
  if (value) params.push(`copies=${encodeURIComponent(value)}`);
  if (opts?.download) params.push("download=1");
  if (opts?.includeTerms !== undefined) params.push(`terms=${opts.includeTerms ? "1" : "0"}`);
  return params.length ? `${base}?${params.join("&")}` : base;
}

/** Public PDF URL for an unlisted LR bearer token, e.g. `/b/<token>?copy_type=transporter`. */
export function publicLrPdfPath(token: string, copyType = "transporter"): string {
  return `/b/${encodeURIComponent(token)}?copy_type=${encodeURIComponent(copyType)}`;
}
