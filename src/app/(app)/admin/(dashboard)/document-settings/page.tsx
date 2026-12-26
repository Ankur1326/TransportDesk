"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronRight, FileText, Receipt, Search, Truck } from "@/components/icons";

const DOCUMENT_SETTINGS = [
  {
    title: "Bilty Settings",
    description: "Bilty and booking number, format, charges, and terms",
    href: "/admin/document-settings/lr",
    icon: FileText,
    iconStyle: "bg-sky-50 text-sky-700",
  },
  {
    title: "Invoice Settings",
    description: "Freight bill charges, terms, and billing rules",
    href: "/admin/document-settings/invoice",
    icon: Receipt,
    iconStyle: "bg-emerald-50 text-emerald-700",
  },
  {
    title: "LHC Settings",
    description: "Lorry hire contract numbering and terms",
    href: "/admin/document-settings/lhc",
    icon: Truck,
    iconStyle: "bg-amber-50 text-amber-700",
  },
] as const;

export default function DocumentSettingsPage() {
  const [query, setQuery] = useState("");
  const filteredSettings = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) return DOCUMENT_SETTINGS;

    return DOCUMENT_SETTINGS.filter(({ title, description }) =>
      `${title} ${description}`.toLocaleLowerCase().includes(normalizedQuery)
    );
  }, [query]);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 pb-8">
      <header>
        <h1 className="text-2xl font-bold text-slate-950">Document Settings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Choose a transport document to manage its settings.
        </p>
      </header>

      <label className="flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 shadow-sm">
        <Search className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search document settings"
          aria-label="Search document settings"
          className="h-full min-w-0 flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
        />
      </label>

      <section aria-labelledby="transport-documents-heading">
        <h2
          id="transport-documents-heading"
          className="mb-2 px-1 text-sm font-semibold uppercase tracking-wide text-slate-500"
        >
          Transport documents
        </h2>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {filteredSettings.map(({ title, description, href, icon: Icon, iconStyle }) => (
            <Link
              key={href}
              href={href}
              className="group flex min-h-20 items-center gap-4 border-b border-slate-100 px-4 py-3 transition-colors last:border-b-0 hover:bg-slate-50 sm:px-5"
            >
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-slate-900">{title}</span>
                <span className="mt-0.5 block text-sm text-slate-500">{description}</span>
              </span>
              <ChevronRight
                className="h-5 w-5 shrink-0 text-sky-600 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          ))}
          {filteredSettings.length === 0 && (
            <p className="px-5 py-8 text-center text-sm text-slate-500">
              No document settings match “{query.trim()}”.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
