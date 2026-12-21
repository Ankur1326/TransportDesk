"use client";

import { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { Search } from "@/components/icons";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import type { ConsignmentSort } from "@/lib/api/consignments";
import { LR_STAGES, type StageCounts } from "@/lib/consignment-stage";

export interface Filters {
  search: string;
  paymentStatus: string;
  podStatus: string;
  /** Trip stage ("" = all). */
  stage: string;
  from: string;
  to: string;
  fromCity: string;
  toCity: string;
  consignor: string;
  consignee: string;
  vehicle: string;
  sort: ConsignmentSort;
}

export const EMPTY_FILTERS: Filters = {
  search: "", paymentStatus: "", podStatus: "", stage: "", from: "", to: "", fromCity: "", toCity: "",
  consignor: "", consignee: "", vehicle: "", sort: "newest",
};

const PAYMENT_OPTIONS = [
  { value: "", label: "All payment statuses" },
  { value: "Pending", label: "Pending" },
  { value: "Partially Paid", label: "Partially Paid" },
  { value: "Paid", label: "Paid" },
];

const POD_OPTIONS = [
  { value: "", label: "All POD statuses" },
  { value: "Pending", label: "POD Pending" },
  { value: "Received", label: "POD Received" },
  { value: "Submitted", label: "POD Submitted" },
];

const stageOptions = (counts?: StageCounts | null) => [
  { value: "", label: "All stages" },
  ...LR_STAGES.map((s) => ({ value: s, label: counts ? `${s} (${counts[s] ?? 0})` : s })),
];

const SORT_OPTIONS: { value: ConsignmentSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "booking_newest", label: "Booking date ↓" },
  { value: "booking_oldest", label: "Booking date ↑" },
];

const MORE_FILTERS: (keyof Filters)[] = [
  "from", "to", "stage", "fromCity", "toCity", "consignor", "consignee", "vehicle",
];

/** Number of filters in effect (sort doesn't count). */
export function activeFilterCount(f: Filters): number {
  return (Object.keys(f) as (keyof Filters)[]).filter((k) => k !== "sort" && f[k] !== "").length;
}

export function FilterBar({
  filters, onChange, onClear, dateError, stageCounts,
}: {
  filters: Filters; onChange: (patch: Partial<Filters>) => void; onClear: () => void; dateError?: string;
  /** Per-stage totals for the option labels (optional). */
  stageCounts?: StageCounts | null;
}) {
  const moreFiltersActive = MORE_FILTERS.some((k) => filters[k] !== "") || filters.sort !== "newest";
  const [showMore, setShowMore] = useState(moreFiltersActive);
  const count = activeFilterCount(filters);

  return (
    <div className="space-y-3">
      <div className="grid items-center gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(230px,1.3fr)_minmax(170px,1fr)_minmax(160px,1fr)_auto]">
        <div className="sm:col-span-2 lg:col-span-1">
          <Input
            placeholder="Search LR no, vehicle, party, e-way bill…"
            aria-label="Search"
            startIcon={<Search className="h-4 w-4" aria-hidden="true" />}
            value={filters.search}
            disableMotion
            onChange={(e) => onChange({ search: e.target.value })}
          />
        </div>
        <Select
          aria-label="Payment status"
          options={PAYMENT_OPTIONS}
          value={filters.paymentStatus}
          size="compact"
          disableMotion
          onChange={(e) => onChange({ paymentStatus: e.target.value })}
        />
        <Select
          aria-label="POD status"
          options={POD_OPTIONS}
          value={filters.podStatus}
          size="compact"
          disableMotion
          onChange={(e) => onChange({ podStatus: e.target.value })}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMore((s) => !s)}
            aria-expanded={showMore}
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-body-sm font-medium text-neutral-600 hover:bg-neutral-50"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> More filters
          </button>
          {count > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-body-sm font-medium text-error-600 hover:bg-error-50"
            >
              <X className="h-4 w-4" aria-hidden="true" /> Clear {count} filter{count > 1 ? "s" : ""}
            </button>
          )}
          {dateError && <span role="alert" className="text-body-sm text-error-600">{dateError}</span>}
        </div>
      </div>

      {showMore && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input type="date" aria-label="From date" title="Booked from" value={filters.from}
            max={filters.to || undefined} disableMotion onChange={(e) => onChange({ from: e.target.value })} />
          <Input type="date" aria-label="To date" title="Booked up to" value={filters.to}
            min={filters.from || undefined} disableMotion onChange={(e) => onChange({ to: e.target.value })} />
          <Select
            aria-label="Trip stage"
            options={stageOptions(stageCounts)}
            value={filters.stage}
            disableMotion
            onChange={(e) => onChange({ stage: e.target.value })}
          />
          <Select
            aria-label="Sort"
            options={SORT_OPTIONS}
            value={filters.sort}
            disableMotion
            onChange={(e) => onChange({ sort: e.target.value as ConsignmentSort })}
          />
          <Input placeholder="From city" aria-label="From city" value={filters.fromCity} disableMotion
            onChange={(e) => onChange({ fromCity: e.target.value })} />
          <Input placeholder="To city" aria-label="To city" value={filters.toCity} disableMotion
            onChange={(e) => onChange({ toCity: e.target.value })} />
          <Input placeholder="Consignor" aria-label="Consignor" value={filters.consignor} disableMotion
            onChange={(e) => onChange({ consignor: e.target.value })} />
          <Input placeholder="Consignee" aria-label="Consignee" value={filters.consignee} disableMotion
            onChange={(e) => onChange({ consignee: e.target.value })} />
          <Input placeholder="Vehicle no" aria-label="Vehicle number" value={filters.vehicle} disableMotion
            onChange={(e) => onChange({ vehicle: e.target.value })} />
        </div>
      )}
    </div>
  );
}
