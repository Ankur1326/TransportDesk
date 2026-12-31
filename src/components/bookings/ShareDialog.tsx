"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import toast from "react-hot-toast";
import { Download, FileText, Loader2, Truck, UserRound, UserRoundCheck, X } from "lucide-react";
import type { ConsignmentListItem } from "@/lib/api/consignments";
import { downloadLrPdf } from "@/lib/api/lr-download";
import type { LrCopyKey } from "@/lib/lr-copies";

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
export function ShareDialog({
  row,
  onClose,
}: {
  row: ConsignmentListItem | null;
  onClose: () => void;
}) {
  if (!row) return null;
  return <ShareOptions key={row._id} row={row} onClose={onClose} />;
}

function ShareOptions({
  row,
  onClose,
}: {
  row: ConsignmentListItem;
  onClose: () => void;
}) {
  const [busyAction, setBusyAction] = useState<Option["key"] | null>(null);
  const [includeTerms, setIncludeTerms] = useState(true);
  const [selectedCopies, setSelectedCopies] = useState<Set<LrCopyKey>>(new Set(["lorry"]));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const downloadAndPrint = async () => {
    if (busyAction) return;
    setBusyAction("all");
    try {
      await downloadLrPdf(row._id, selectedKeys(), includeTerms);
      window.open(
        `/api/admin/consignments/${encodeURIComponent(row._id)}/pdf?copies=${encodeURIComponent(selectedKeys().join(","))}&terms=${includeTerms ? "1" : "0"}`,
        "_blank",
        "noopener"
      );
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't download the PDF.");
      setBusyAction(null);
    }
  };

  const selectedKeys = () => [...selectedCopies];

  const toggleCopy = (key: LrCopyKey) => {
    setSelectedCopies((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Download and print LR ${row.consignmentNumber}`}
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
          Select one or more copies to download or print.
        </p>

        <div className="flex flex-col gap-4">
          {OPTIONS.filter((o) => o.key !== "all").map((o) => (
            <label key={o.key} className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3 text-body-md font-medium text-slate-700 shadow-sm">
              <input
                type="checkbox"
                checked={selectedCopies.has(o.key as LrCopyKey)}
                onChange={() => toggleCopy(o.key as LrCopyKey)}
              />
              {o.icon}
              {o.label}
            </label>
          ))}
        </div>

        <label className="mt-5 flex items-center gap-2 border-t border-neutral-200 pt-4 text-body-sm text-neutral-600">
          <input
            type="checkbox"
            checked={includeTerms}
            onChange={(event) => setIncludeTerms(event.target.checked)}
            className="h-4 w-4 accent-brand-700"
          />
          <span>Include terms &amp; conditions</span>
        </label>

        <button
          type="button"
          disabled={busyAction !== null || selectedCopies.size === 0}
          onClick={() => void downloadAndPrint()}
          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-700 px-4 py-3 font-semibold text-white disabled:opacity-50"
        >
          {busyAction ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Download &amp; Print
        </button>
      </div>
    </div>
  );
}
