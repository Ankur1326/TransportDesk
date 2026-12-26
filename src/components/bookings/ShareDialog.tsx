"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import toast from "react-hot-toast";
import { Download, FileText, Link2, Loader2, Truck, UserRound, UserRoundCheck, X } from "lucide-react";
import type { ConsignmentListItem } from "@/lib/api/consignments";
import { createPublicLrPdfLink, getApiErrorMessage } from "@/lib/api/consignments";
import { downloadLrPdf } from "@/lib/api/lr-download";
import { LR_STANDARD_COPIES, type LrCopyKey } from "@/lib/lr-copies";

type Option = { key: LrCopyKey | "all"; label: string; icon: ReactNode };

const OPTIONS: Option[] = [
  { key: "lorry", label: "Lorry Copy", icon: <Truck /> },
  { key: "consignee", label: "Consignee Copy", icon: <UserRoundCheck /> },
  { key: "consignor", label: "Consignor Copy", icon: <UserRound /> },
  { key: "transporter", label: "Transporter Copy", icon: <Truck /> },
  { key: "file", label: "File Copy", icon: <FileText /> },
  { key: "all", label: "Download All", icon: <Download /> },
];

/** Download an LR copy or copy an unlisted public URL for that copy. */
export function ShareDialog({ row, onClose }: { row: ConsignmentListItem | null; onClose: () => void }) {
  if (!row) return null;
  return <ShareOptions key={row._id} row={row} onClose={onClose} />;
}

function ShareOptions({ row, onClose }: { row: ConsignmentListItem; onClose: () => void }) {
  const [busyAction, setBusyAction] = useState<{ key: Option["key"]; type: "download" | "link" } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const download = async (key: Option["key"]) => {
    if (busyAction) return;
    setBusyAction({ key, type: "download" });
    try {
      await downloadLrPdf(row._id, key === "all" ? LR_STANDARD_COPIES : key);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't download the PDF.");
      setBusyAction(null);
    }
  };

  const copyLink = async (key: Option["key"]) => {
    if (busyAction) return;
    setBusyAction({ key, type: "link" });
    try {
      const url = await createPublicLrPdfLink(row._id, key);
      await navigator.clipboard.writeText(url);
      toast.success(`${OPTIONS.find((option) => option.key === key)?.label ?? "LR"} link copied.`);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Couldn't create the public LR link."));
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Share LR ${row.consignmentNumber}`}
        className="relative w-full max-w-xs rounded-2xl bg-neutral-50 p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 rounded-full p-1.5 text-neutral-500 hover:bg-neutral-200"
        >
          <X className="h-4 w-4" />
        </button>
        <p className="mb-4 text-center text-body-sm font-semibold text-neutral-700">
          LR {row.consignmentNumber}
        </p>
        <p className="mb-4 text-center text-caption text-neutral-500">
          Download a copy or copy its public PDF link.
        </p>

        <div className="flex flex-col gap-4">
          {OPTIONS.map((o) => {
            const isDownloading = busyAction?.key === o.key && busyAction.type === "download";
            const isCopyingLink = busyAction?.key === o.key && busyAction.type === "link";
            return (
              <div key={o.key} className="flex w-full gap-2">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void download(o.key)}
                  className="flex min-w-0 flex-1 items-center justify-center gap-3 rounded-full bg-white px-4 py-3 text-body-md font-medium text-slate-700 shadow-md hover:shadow-lg disabled:cursor-wait disabled:opacity-60 [&>svg]:h-6 [&>svg]:w-6 [&>svg]:shrink-0 [&>svg]:text-slate-400"
                >
                  {isDownloading ? <Loader2 aria-hidden="true" /> : o.icon}
                  {isDownloading ? "Preparing PDF…" : o.label}
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void copyLink(o.key)}
                  aria-label={`Copy ${o.label} public link`}
                  title={`Copy ${o.label} public link`}
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-slate-500 shadow-md hover:text-brand-700 disabled:cursor-wait disabled:opacity-60"
                >
                  {isCopyingLink ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Link2 className="h-5 w-5" aria-hidden="true" />}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
