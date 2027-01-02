"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { CompanyProfileGate } from "@/components/admin/CompanyProfileGate";
import { useRouter, useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { ClipboardList, FileText } from "lucide-react";
import { ArrowDown, X } from "@/components/icons";

import {
  createConsignment,
  getConsignment,
  getApiErrorMessage,
  updateConsignment,
} from "@/lib/api/consignments";
import { Loading } from "@/components/ui/Loading";

import { ConsignmentInfoSection } from "@/components/billing/ConsignmentInfoSection";
import { RouteSection } from "@/components/billing/RouteSection";
import { PartyCard } from "@/components/billing/PartyCard";
import { TruckIllustration } from "@/components/billing/TruckIllustration";
import { ShipmentDetailsSection } from "@/components/billing/Shipmentdetailssection";
import { LoadTypeSection } from "@/components/billing/Loadtypesection";
import { TransportDetailsSection } from "@/components/billing/Transportdetailssection";
import { ChargesSection } from "@/components/billing/Chargessection";
import { GstSection } from "@/components/billing/Gstsection";
import { BillingSummary } from "@/components/billing/Billingsummary";
import { PaymentSection } from "@/components/billing/Paymentsection";
import { InsuranceSection } from "@/components/billing/Insurancesection";
import { AdditionalInfoSection } from "@/components/billing/Additionalinfosection";
import { FormActionsBar } from "@/components/billing/Formactionsbar";
import { PrintPreview } from "@/components/billing/Printpreview";
import { ShareDialog } from "@/components/bookings/ShareDialog";
import type { ConsignmentListItem } from "@/lib/api/consignments";

import { billingFormSchema, buildDefaultValues, type BillingFormValues } from "@/lib/validations/billing";
import { fetchNextConsignmentNumber, generateConsignmentNumber, saveConsignmentNumber } from "@/lib/generateConsignmentNumber";
import { chargeLinesFromLegacy, DEFAULT_CHARGE_DEFINITIONS } from "@/lib/charges";
import type { ChargeDefinition } from "@/lib/charges";
import { useCompanySettings } from "@/hooks/useCompanySettings";

const DRAFT_STORAGE_KEY = "uts:billing-draft:v1";
const AUTOSAVE_DEBOUNCE_MS = 1200;
const FORM_SECTIONS = [
  { id: "consignment-details", label: "LR details" },
  { id: "consignment-parties", label: "Parties" },
  { id: "consignment-route", label: "Route" },
  { id: "consignment-shipment", label: "Goods & vehicle" },
  { id: "consignment-billing", label: "Charges & payment" },
  { id: "consignment-additional", label: "Optional details" },
] as const;

function toDateInputValue(value: unknown): string {
  if (typeof value !== "string") return "";
  const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
  return match?.[1] ?? "";
}

function toDateTimeInputValue(value: unknown): string {
  if (typeof value !== "string") return "";
  const match = value.match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);
  return match ? `${match[1]}T${match[2]}` : "";
}

function readDraft(): BillingFormValues | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as BillingFormValues) : null;
  } catch {
    return null;
  }
}

function TransportBillingForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");
  const { settings: companySettings, isLoading: isLoadingSettings } = useCompanySettings();

  const [draftBanner, setDraftBanner] = useState<BillingFormValues | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  /** The saved LR shown in the "View & Print" popup after Save & Print. */
  const [printTarget, setPrintTarget] = useState<ConsignmentListItem | null>(null);
  const [recordId, setRecordId] = useState<string | null>(editId);
  const [isLoadingRecord, setIsLoadingRecord] = useState(Boolean(editId));
  const initialNumberRef = useRef(generateConsignmentNumber());

  const methods = useForm<BillingFormValues>({
    resolver: zodResolver(billingFormSchema),
    defaultValues: buildDefaultValues(initialNumberRef.current),
    mode: "onBlur",
  });

  const {
    handleSubmit,
    watch,
    reset,
    formState: { isDirty, isSubmitting },
  } = methods;

  // New consignment: the ref above is just an instant local placeholder — replace it
  // with the real next number from the database as soon as it resolves, but only if
  // the person hasn't already started editing the field themselves.
  useEffect(() => {
    if (editId) return;

    let cancelled = false;
    fetchNextConsignmentNumber().then((nextNumber) => {
      if (cancelled) return;
      const current = methods.getValues("consignmentNumber");
      if (current === initialNumberRef.current) {
        methods.setValue("consignmentNumber", nextNumber, { shouldDirty: false, shouldValidate: false });
        initialNumberRef.current = nextNumber;
      }
    });

    return () => {
      cancelled = true;
    };
    // Only ever run once on mount for a fresh consignment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId]);

  // Editing an existing consignment: load it from the backend instead of a fresh draft.
  useEffect(() => {
    if (!editId || isLoadingSettings) return;

    let cancelled = false;
    setIsLoadingRecord(true);

    getConsignment(editId)
      .then((record) => {
        if (cancelled) return;
        const defaults = buildDefaultValues(record.consignmentNumber);
        const charges = record.charges as BillingFormValues["charges"];
        const legacyDefinitions = [
          ...companySettings.chargeDefinitions,
          ...DEFAULT_CHARGE_DEFINITIONS.filter((definition) =>
            !companySettings.chargeDefinitions.some((current) => current.id === definition.id)
          ),
        ];
        const chargeLines = Array.isArray(charges.chargeLines)
          ? charges.chargeLines
          : chargeLinesFromLegacy(
            charges,
            legacyDefinitions,
            "bilty"
          );
        const normalizedRecord = {
          ...defaults,
          ...record,
          bookingDate: toDateInputValue(record.bookingDate),
          cnsDate: toDateInputValue(record.cnsDate),
          validUpTo: toDateTimeInputValue(record.validUpTo),
          invoiceDate: toDateInputValue(record.invoiceDate),
          from: { ...defaults.from, ...record.from },
          to: { ...defaults.to, ...record.to },
          consignor: { ...defaults.consignor, ...record.consignor },
          consignee: { ...defaults.consignee, ...record.consignee },
          shipment: { ...defaults.shipment, ...record.shipment },
          vehicle: { ...defaults.vehicle, ...record.vehicle, expectedDeliveryDate: toDateInputValue(record.vehicle?.expectedDeliveryDate) },
          charges: { ...defaults.charges, ...charges, chargeLines },
          tax: { ...defaults.tax, ...record.tax },
          payment: { ...defaults.payment, ...record.payment },
          insurance: { ...defaults.insurance, ...record.insurance, date: toDateInputValue(record.insurance?.date) },
        };
        reset(normalizedRecord);
        setRecordId(record._id);
      })
      .catch((error) => {
        if (cancelled) return;
        toast.error(getApiErrorMessage(error, "Couldn't load that consignment."));
      })
      .finally(() => {
        if (!cancelled) setIsLoadingRecord(false);
      });

    return () => {
      cancelled = true;
    };
  }, [companySettings.chargeDefinitions, editId, isLoadingSettings, reset]);

  useEffect(() => {
    if (editId || isLoadingSettings) return;
    const currentLines = methods.getValues("charges.chargeLines");
    if (currentLines?.length) return;
    methods.setValue(
      "charges.chargeLines",
      companySettings.chargeDefinitions
        .filter((charge) => charge.includeOnBilty)
        .map((charge) => ({ chargeId: charge.id, name: charge.name, amount: charge.defaultAmount ?? 0 })),
      { shouldDirty: false }
    );
  }, [companySettings.chargeDefinitions, editId, isLoadingSettings, methods]);

  // Offer to restore an existing draft rather than silently overwriting it (new consignments only).
  useEffect(() => {
    if (editId) return;
    const existing = readDraft();
    if (existing) setDraftBanner(existing);
  }, [editId]);

  // Autosave to localStorage, debounced.
  useEffect(() => {
    const subscription = watch((values) => {
      const handle = setTimeout(() => {
        try {
          window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(values));
        } catch {
          // Storage may be unavailable (private browsing, quota) — fail silently, autosave is a convenience.
        }
      }, AUTOSAVE_DEBOUNCE_MS);
      return () => clearTimeout(handle);
    });
    return () => subscription.unsubscribe();
  }, [watch]);

  // Local draft cache — kept as an offline-friendly fallback alongside the backend save.
  const cacheDraftLocally = (values: BillingFormValues) => {
    saveConsignmentNumber(values.consignmentNumber);
    window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(values));
  };

  /** Creates the consignment on first save, updates it on every save after that. */
  const persistToBackend = async (values: BillingFormValues) => {
    let saved;
    if (recordId) {
      saved = await updateConsignment(recordId, values);
    } else {
      saved = await createConsignment(values);
      setRecordId(saved._id);
      router.replace(`/admin/consignment/new?id=${saved._id}`);
    }
    // The server saves new consignor / consignee as customers — keep the form linked to them.
    for (const party of ["consignor", "consignee"] as const) {
      const customerId = saved[party]?.customerId;
      if (customerId) {
        methods.setValue(`${party}.customerId`, customerId, { shouldDirty: false, shouldValidate: false });
      }
    }
    return saved;
  };

  const onSaveAndPrint = handleSubmit(
    async (values) => {
      cacheDraftLocally(values);
      try {
        const saved = await persistToBackend(values);
        setPrintTarget(saved as unknown as ConsignmentListItem);
      } catch (error) {
        toast.error(getApiErrorMessage(error, "Couldn't save the bilty. Please try again."));
      }
    },
    () => toast.error("Please fix the highlighted fields before printing.")
  );

  const onReset = async () => {
    const nextNumber = await fetchNextConsignmentNumber();
    const fresh = buildDefaultValues(nextNumber);
    initialNumberRef.current = nextNumber;
    reset(fresh);
    setRecordId(null);
    window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    if (editId) router.replace("/admin/consignment/new");
    toast.success("Form reset.");
  };

  const values = watch();
  const formChargeDefinitions: ChargeDefinition[] = (values.charges?.chargeLines ?? []).map((line) => {
    const configured = companySettings.chargeDefinitions.find((charge) => charge.id === line.chargeId);
    const legacy = DEFAULT_CHARGE_DEFINITIONS.find((charge) => charge.id === line.chargeId);
    return {
      id: line.chargeId,
      name: line.name,
      defaultAmount: configured?.defaultAmount ?? 0,
      includeOnBilty: true,
      includeOnBill: configured?.includeOnBill ?? false,
      ...(legacy?.legacyBiltyField ? { legacyBiltyField: legacy.legacyBiltyField } : {}),
      ...(legacy?.legacyBillField ? { legacyBillField: legacy.legacyBillField } : {}),
    };
  });

  if (isLoadingRecord) {
    return <Loading fullPage label="Loading consignment…" />;
  }

  return (
    <FormProvider {...methods}>
      {/* ================================================================ */}
      {/* DRAFT BANNER                                                     */}
      {/* ================================================================ */}

      {draftBanner && (
        <div className="mb-6 rounded-xl border border-brand-200 bg-brand-50/80 px-5 py-2 shadow-sm print:hidden">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-100 text-brand-700">
                <span className="text-sm font-bold">!</span>
              </div>

              <div>
                <p className="text-sm font-semibold text-brand-900">
                  Unsaved draft available
                </p>

                <p className="mt-0.5 text-sm text-brand-700">
                  You have an unsaved draft for Consignment No.{" "}
                  <span className="font-semibold">
                    {draftBanner.consignmentNumber}
                  </span>
                  . Would you like to restore it?
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  reset(draftBanner);
                  setDraftBanner(null);
                  toast.success("Draft restored.");
                }}
                className="focus-ring rounded-lg bg-brand-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800"
              >
                Restore Draft
              </button>

              <button
                type="button"
                onClick={() => {
                  window.localStorage.removeItem(DRAFT_STORAGE_KEY);
                  setDraftBanner(null);
                }}
                aria-label="Dismiss and discard saved draft"
                className="focus-ring rounded-lg p-2 text-brand-700 transition hover:bg-brand-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      <ShareDialog row={printTarget} onClose={() => setPrintTarget(null)} />

      {previewOpen ? (
        <PrintPreview
          values={values}
          onClose={() => setPreviewOpen(false)}
        />
      ) : (
        <form
          className="mx-auto max-w-[1320px] space-y-4 pb-24 text-[12px]"
          onSubmit={(e) => e.preventDefault()}
        >
          <header className="uts-rise relative overflow-hidden px-5 py-4  sm:px-6">
            <div className="relative z-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-sky-600 shadow-inner">
                  <FileText className="size-7" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-sky-600">Transport Documents</p>
                  <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-[28px]">
                    {editId ? "Edit Consignment" : "Create Lorry Receipt"}
                  </h1>
                  <p className="mt-1 max-w-xl text-sm text-slate-500">
                    Enter the shipment, parties, route and charges. Your draft is saved automatically in this browser.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 md:justify-end">
                <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-white bg-white px-5 py-3 shadow-sm ring-1 ring-sky-100">
                  <ClipboardList className="size-5 text-sky-700" aria-hidden="true" />
                  <span className="text-[13px] font-medium text-slate-500">LR No.</span>
                  <span className="uts-pop inline-block text-xl font-bold text-sky-900">
                    {values.consignmentNumber || "—"}
                  </span>
                </div>
              </div>
            </div>

            {/* Truck scene sits behind the content on wide screens, between the title and the LR No. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-40 hidden w-[440px] items-end justify-end lg:flex xl:right-48"
            >
              <TruckIllustration className="h-[130px]" />
            </div>
          </header>

          {/* {sectionNav} */}

          <div id="consignment-details" className="scroll-mt-24">
            <ConsignmentInfoSection />
          </div>

          <section id="consignment-parties" className="scroll-mt-24">
            <div className="grid items-start gap-3 lg:grid-cols-2">
              <PartyCard
                prefix="consignor"
                title="Consignor"
                description="Party sending the goods."
              />
              <PartyCard
                prefix="consignee"
                title="Consignee"
                description="Party receiving the goods."
              />
            </div>
          </section>

          <section id="consignment-route" className="scroll-mt-24">
            <div className="grid items-start gap-3 lg:grid-cols-[1.5fr_1fr]">
              <RouteSection />
              <LoadTypeSection />
            </div>
          </section>

          <section id="consignment-shipment" className="scroll-mt-24">
            <div className="mb-2">
              <h2 className="text-sm font-bold text-slate-900">Goods & transport</h2>
              <p className="mt-0.5 text-xs text-slate-500">Add package, weight, invoice and vehicle information.</p>
            </div>
            <div className="grid items-start gap-3 xl:grid-cols-2">
              <ShipmentDetailsSection />
              <TransportDetailsSection />
            </div>
          </section>

          <section id="consignment-billing" className="scroll-mt-24">
            <div className="mb-2">
              <h2 className="text-sm font-bold text-slate-900">Charges & payment</h2>
              <p className="mt-0.5 text-xs text-slate-500">Enter freight and tax; totals update as you type.</p>
            </div>
            <div className="grid items-start gap-3 xl:grid-cols-[1.4fr_1fr]">
              <ChargesSection chargeDefinitions={formChargeDefinitions} />
              <div className="space-y-3">
                <BillingSummary />
                <GstSection />
              </div>
            </div>
            <div className="mt-3">
              <PaymentSection />
            </div>
          </section>

          <section id="consignment-additional" className="scroll-mt-24">
            <details className="group rounded-xl border border-slate-200 bg-white shadow-sm">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden">
                <span>
                  <span className="block text-sm font-bold text-slate-900">Optional details</span>
                  <span className="mt-0.5 block text-xs text-slate-500">Insurance and private internal notes</span>
                </span>
                <ArrowDown className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-open:rotate-180" aria-hidden="true" />
              </summary>
              <div className="grid items-start gap-3 border-t border-slate-100 p-3 lg:grid-cols-2">
                <InsuranceSection />
                <AdditionalInfoSection />
              </div>
            </details>
          </section>

          <FormActionsBar
            isDirty={isDirty}
            isSubmitting={isSubmitting}
            onSaveAndPrint={onSaveAndPrint}
            onReset={onReset}
          />
        </form>
      )}
    </FormProvider>
  );
}

export default function TransportBillingFormPage() {
  return (
    <Suspense fallback={<Loading fullPage label="Loading…" />}>
      <CompanyProfileGate action="create a bilty" editParam="id">
        <TransportBillingForm />
      </CompanyProfileGate>
    </Suspense>
  );
}