"use client";

import Link from "next/link";
import { useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, Check, ImagePlus, Loader2, Save, Trash2 } from "@/components/icons";
import { Button } from "@/components/Button";
import { Input } from "@/components/ui/Input";
import {
  DEFAULT_COMPANY_SETTINGS,
  normalizeCompanySettings,
  type CompanyFieldVisibilityKey,
  type CompanySettingsResponse,
  type LRFormat,
  type CompanySettingsValues,
} from "@/lib/company-settings";
import type { ChargeDefinition } from "@/lib/charges";
import { LrFormatGallery } from "@/components/settings/LrFormatGallery";
import { CompanyAccountTab } from "@/components/settings/CompanyAccountTab";
import { ChargeSettingsSection } from "@/components/settings/ChargeSettingsSection";

export type SettingsEditorSection = "common" | "bilty" | "invoice" | "lhc";

const SETTINGS_SECTION_INFO: Record<SettingsEditorSection, { title: string; description: string }> = {
  common: {
    title: "Common Settings",
    description: "Company and payment details shared across your transport documents.",
  },
  bilty: {
    title: "Bilty Settings",
    description: "Configure the bilty (LR) number, layout, charges, and printed terms.",
  },
  invoice: {
    title: "Invoice Settings",
    description: "Configure freight bill terms, charges, and billing rules.",
  },
  lhc: {
    title: "LHC Settings",
    description: "Configure lorry hire contract numbering and printed terms.",
  },
};

type TextSettingKey = Exclude<
  keyof CompanySettingsValues,
  | "consignmentStartNumber"
  | "lorryHireStartNumber"
  | "docExpiryWarnDays"
  | "accountType"
  | "lrFormat"
  | "biltyPrintLayout"
  | "lrFormatBackgrounds"
  | "chargeDefinitions"
  | "fieldVisibility"
  | "requirePodBeforeBilling"
>;
type ImageSettingKey = "companyLogo" | "signature" | "upiQrCode";

function Field({
  label,
  children,
  required = false,
  helper,
}: {
  label: string;
  children: ReactNode;
  required?: boolean;
  helper?: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-medium text-slate-700">
        {label}{required && <span className="ml-1 text-red-600">*</span>}
      </span>
      {children}
      {helper && <span className="block text-xs text-slate-500">{helper}</span>}
    </label>
  );
}

const inputClassName =
  "w-full rounded-none border-0 border-b border-neutral-300 bg-neutral-100 px-3 text-[13px] font-medium text-neutral-900 outline-none transition-colors hover:bg-neutral-200/60 focus:border-brand-600 focus:bg-white focus:shadow-[inset_0_-1px_0_var(--color-brand-600)]";

async function readImageFile(file: File): Promise<string> {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    throw new Error("Choose a PNG, JPEG, or WebP image.");
  }
  if (file.size > 256 * 1024) {
    throw new Error("Each image must be no larger than 256 KB.");
  }

  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Unable to read the selected image"));
    };
    reader.onerror = () => reject(new Error("Unable to read the selected image"));
    reader.readAsDataURL(file);
  });
}

function ImageSetting({
  title,
  description,
  value,
  onChange,
  onRemove,
}: {
  title: string;
  description: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-slate-200 p-3 sm:flex-row sm:items-center">
      <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-50">
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt={title} className="h-full w-full object-contain" />
        ) : (
          <ImagePlus className="h-8 w-8 text-slate-400" aria-hidden="true" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="font-semibold text-slate-900">{title}</h3>
        <p className="text-xs text-slate-500">{description} PNG, JPEG or WebP, max 256 KB.</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <label className="focus-ring inline-flex h-9 cursor-pointer items-center rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
            Choose image
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={onChange}
            />
          </label>
          {value && (
            <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Remove
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function SettingsSection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="scroll-mt-36 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <header className="border-b border-slate-100 px-4 py-4 sm:px-5">
        <h2 id={`${id}-title`} className="text-lg font-bold text-slate-950">{title}</h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </header>
      <div className="space-y-4 p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function SettingsEditor({ section }: { section: SettingsEditorSection }) {
  const [settings, setSettings] = useState<CompanySettingsValues>(DEFAULT_COMPANY_SETTINGS);
  const [isLoading, setLoading] = useState(true);
  const [isSaving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [savedMessage, setSavedMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadSettings() {
      try {
        const response = await fetch("/api/admin/settings", { cache: "no-store" });
        const result = (await response.json()) as CompanySettingsResponse;
        if (!response.ok || !result.success || !result.data) {
          throw new Error(result.message || "Unable to load company settings");
        }
        if (!cancelled) {
          setSettings(normalizeCompanySettings(result.data));
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(error instanceof Error ? error.message : "Unable to load company settings");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadSettings();
    return () => {
      cancelled = true;
    };
  }, []);

  function updateText(field: TextSettingKey, value: string) {
    setSettings((current) => ({ ...current, [field]: value }));
    setSavedMessage("");
  }

  function updateValue<Key extends keyof CompanySettingsValues>(
    field: Key,
    value: CompanySettingsValues[Key]
  ) {
    setSettings((current) => ({ ...current, [field]: value }));
    setSavedMessage("");
  }

  function updateVisibility(field: CompanyFieldVisibilityKey, visible: boolean) {
    setSettings((current) => ({
      ...current,
      fieldVisibility: { ...current.fieldVisibility, [field]: visible },
    }));
    setSavedMessage("");
  }

  async function handleImageChange(field: ImageSettingKey, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const dataUrl = await readImageFile(file);
      setSettings((current) => ({ ...current, [field]: dataUrl }));
      setErrorMessage("");
      setSavedMessage("");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to read the selected image");
    }
  }

  async function handleLRBackgroundChange(format: LRFormat, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const backgroundImage = await readImageFile(file);
      setSettings((current) => ({
        ...current,
        lrFormatBackgrounds: {
          ...current.lrFormatBackgrounds,
          [format]: { ...current.lrFormatBackgrounds[format], backgroundImage },
        },
      }));
      setErrorMessage("");
      setSavedMessage("");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to read the selected image");
    }
  }

  function updateLRBackgroundColor(format: LRFormat, backgroundColor: string) {
    setSettings((current) => ({
      ...current,
      lrFormatBackgrounds: {
        ...current.lrFormatBackgrounds,
        [format]: { ...current.lrFormatBackgrounds[format], backgroundColor },
      },
    }));
    setSavedMessage("");
  }

  function addCharge(target: "bilty" | "bill") {
    const definition: ChargeDefinition = {
      id: `custom-${crypto.randomUUID().replaceAll("-", "")}`,
      name: "",
      defaultAmount: null,
      includeOnBilty: target === "bilty",
      includeOnBill: target === "bill",
    };
    setSettings((current) => ({
      ...current,
      chargeDefinitions: [...current.chargeDefinitions, definition],
    }));
    setSavedMessage("");
  }

  function updateCharge(
    id: string,
    update: Partial<Pick<ChargeDefinition, "name" | "defaultAmount">>
  ) {
    setSettings((current) => ({
      ...current,
      chargeDefinitions: current.chargeDefinitions.map((charge) =>
        charge.id === id ? { ...charge, ...update } : charge
      ),
    }));
    setSavedMessage("");
  }

  function toggleCharge(target: "bilty" | "bill", id: string, included: boolean) {
    const field = target === "bilty" ? "includeOnBilty" : "includeOnBill";
    setSettings((current) => ({
      ...current,
      chargeDefinitions: current.chargeDefinitions.map((charge) =>
        charge.id === id ? { ...charge, [field]: included } : charge
      ),
    }));
    setSavedMessage("");
  }

  function removeCharge(id: string) {
    setSettings((current) => ({
      ...current,
      chargeDefinitions: current.chargeDefinitions.filter((charge) => charge.id !== id),
    }));
    setSavedMessage("");
  }

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setErrorMessage("");
    setSavedMessage("");

    try {
      const response = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const result = (await response.json()) as CompanySettingsResponse;
      if (!response.ok || !result.success || !result.data) {
        throw new Error(result.message || "Unable to save company settings");
      }
      setSettings(normalizeCompanySettings(result.data));
      setSavedMessage("Settings saved successfully.");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Unable to save company settings");
    } finally {
      setSaving(false);
    }
  }

  const sectionInfo = SETTINGS_SECTION_INFO[section];

  return (
    <div className="w-full space-y-4 pb-8">
      {isLoading ? (
        <div className="flex min-h-40 items-center justify-center rounded-xl border border-slate-200 bg-white text-sm text-slate-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" />
          Loading settings…
        </div>
      ) : (
        <form
          onSubmit={(event) => {
            void saveSettings(event);
          }}
          className="space-y-4"
        >
          <div className="sticky top-0 z-40 -mx-3 border-y border-slate-200 bg-white/95 px-3 py-2 shadow-sm backdrop-blur dark:border-brand-800 dark:bg-brand-950/95">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {section !== "common" && (
                <Link
                  href="/admin/document-settings"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  All document settings
                </Link>
              )}

              <div aria-live="polite" className="text-xs">
                {errorMessage && <p className="font-medium text-red-700">{errorMessage}</p>}
                {savedMessage && (
                  <p className="flex items-center gap-1 font-medium text-emerald-700">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    {savedMessage}
                  </p>
                )}
              </div>

              <Button type="submit" isLoading={isSaving} size="sm">
                <Save className="h-4 w-4" aria-hidden="true" />
                Save changes
              </Button>
            </div>
          </div>

          {section === "bilty" && (
            <SettingsSection
              id="bilty-settings"
              title="Bilty / Booking"
              description="Settings used when creating and printing a bilty (LR)."
            >
              <div className="max-w-xl">
                <Field
                  label="Bilty starting number"
                  required
                  helper="The first new bilty uses this number. New bilties continue from the highest number already used."
                >
                  <input
                    className={`${inputClassName} h-10`}
                    type="number"
                    min={1}
                    max={999999999999}
                    step={1}
                    value={settings.consignmentStartNumber}
                    required
                    onChange={(event) => updateValue("consignmentStartNumber", Number(event.target.value))}
                  />
                </Field>
              </div>

              <div className="max-w-xl">
                <Field
                  label="Two-bilty print layout"
                  helper="Choose whether two selected bilties share one portrait page or print as separate landscape pages."
                >
                  <select
                    className={`${inputClassName} h-10`}
                    value={settings.biltyPrintLayout}
                    onChange={(event) =>
                      updateValue(
                        "biltyPrintLayout",
                        event.target.value as CompanySettingsValues["biltyPrintLayout"]
                      )
                    }
                  >
                    <option value="paired-portrait">Two bilties on one portrait page</option>
                    <option value="separate-landscape">Separate landscape pages</option>
                  </select>
                </Field>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <Input
                    label="Third-party GST label"
                    value={settings.thirdPartyBillingLabel}
                    maxLength={160}
                    placeholder={settings.companyName.trim() || "Company name"}
                    onChange={(event) => updateText("thirdPartyBillingLabel", event.target.value)}
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Leave blank to use your company name on the printed GST section.
                  </p>
                </div>
                <div>
                  <Input
                    label="TBB AT label"
                    value={settings.tbbAtLabel}
                    maxLength={80}
                    placeholder="Optional billing location or name"
                    onChange={(event) => updateText("tbbAtLabel", event.target.value)}
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Printed after “TBB AT” on the LR.
                  </p>
                </div>
              </div>

              <ChargeSettingsSection
                target="bilty"
                charges={settings.chargeDefinitions}
                onAdd={() => addCharge("bilty")}
                onUpdate={updateCharge}
                onToggle={(id, included) => toggleCharge("bilty", id, included)}
                onRemove={removeCharge}
              />

              <LrFormatGallery
                settings={settings}
                onSelect={(format) => updateValue("lrFormat", format)}
                onBackgroundColor={updateLRBackgroundColor}
                onBackgroundImage={(format, event) => void handleLRBackgroundChange(format, event)}
                onRemoveBackgroundImage={(format) => {
                  setSettings((current) => ({
                    ...current,
                    lrFormatBackgrounds: {
                      ...current.lrFormatBackgrounds,
                      [format]: { ...current.lrFormatBackgrounds[format], backgroundImage: "" },
                    },
                  }));
                  setSavedMessage("");
                }}
              />

              <Field label="Default LR terms and conditions">
                <textarea
                  className={`${inputClassName} min-h-24 py-2`}
                  rows={3}
                  maxLength={10000}
                  value={settings.lrTerms}
                  onChange={(event) => updateText("lrTerms", event.target.value)}
                />
              </Field>
            </SettingsSection>
          )}

          {section === "invoice" && (
            <SettingsSection
              id="invoice-settings"
              title="Invoice / Bills"
              description="Set the default terms, charge options, and billing rules for freight bills."
            >
              <ChargeSettingsSection
                target="bill"
                charges={settings.chargeDefinitions}
                onAdd={() => addCharge("bill")}
                onUpdate={updateCharge}
                onToggle={(id, included) => toggleCharge("bill", id, included)}
                onRemove={removeCharge}
              />

              <Field label="Default invoice terms and conditions">
                <textarea
                  className={`${inputClassName} min-h-24 py-2`}
                  rows={3}
                  maxLength={10000}
                  value={settings.invoiceTerms}
                  onChange={(event) => updateText("invoiceTerms", event.target.value)}
                />
              </Field>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-brand-700"
                  checked={settings.requirePodBeforeBilling}
                  onChange={(event) => updateValue("requirePodBeforeBilling", event.target.checked)}
                />
                <span>
                  <span className="block text-sm font-semibold text-slate-900">Require POD before billing</span>
                  <span className="block text-xs text-slate-500">
                    When on, an LR can&apos;t be added to a bill until its POD is marked Received or Submitted.
                    When off, billing an LR without a POD only shows a warning.
                  </span>
                </span>
              </label>
            </SettingsSection>
          )}

          {section === "lhc" && (
            <SettingsSection
              id="lhc-settings"
              title="LHC (Lorry Hire Contract)"
              description="Set the starting contract number and default terms for lorry hire contracts."
            >
              <div className="max-w-xl space-y-4">
                <Field
                  label="LHC starting number"
                  required
                  helper="The first contract is numbered LHC/<this number>. New contracts continue from the highest number already used."
                >
                  <input
                    className={`${inputClassName} h-10`}
                    type="number"
                    min={1}
                    max={999999999999}
                    step={1}
                    value={settings.lorryHireStartNumber}
                    required
                    onChange={(event) => updateValue("lorryHireStartNumber", Number(event.target.value))}
                  />
                </Field>
                <Field label="Default LHC terms and conditions">
                  <textarea
                    className={`${inputClassName} min-h-24 py-2`}
                    rows={3}
                    maxLength={10000}
                    value={settings.lorryHireTerms}
                    onChange={(event) => updateText("lorryHireTerms", event.target.value)}
                  />
                </Field>
              </div>
            </SettingsSection>
          )}

          {section === "common" && (
            <SettingsSection
              id="common-settings"
              title="Common Settings"
              description="Company details, payment information, and options shared across documents."
            >
              <CompanyAccountTab
                settings={settings}
                onText={updateText}
                onVisibility={updateVisibility}
                onImage={(field, event) => void handleImageChange(field, event)}
              />

              <section className="space-y-4 rounded-xl border border-slate-200 p-4">
                <header>
                  <h3 className="font-semibold text-slate-900">Payment details</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Bank and UPI information used on documents for receiving payments.
                  </p>
                </header>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  <Input label="Account holder name" value={settings.accountHolderName} maxLength={160} onChange={(event) => updateText("accountHolderName", event.target.value)} />
                  <Input label="Name of bank" value={settings.bankName} maxLength={160} onChange={(event) => updateText("bankName", event.target.value)} />
                  <Input label="Account number" value={settings.accountNumber} maxLength={34} autoComplete="off" onChange={(event) => updateText("accountNumber", event.target.value)} />
                  <Input label="IFSC code" value={settings.ifscCode} maxLength={11} autoCapitalize="characters" onChange={(event) => updateText("ifscCode", event.target.value.toUpperCase())} />
                  <Input label="Bank branch" value={settings.bankBranch} maxLength={160} onChange={(event) => updateText("bankBranch", event.target.value)} />
                  <Field label="Account type">
                    <select
                      className={`${inputClassName} h-10`}
                      value={settings.accountType}
                      onChange={(event) => updateValue("accountType", event.target.value as CompanySettingsValues["accountType"])}
                    >
                      <option value="Current">Current</option>
                      <option value="Saving">Saving</option>
                      <option value="Others">Others</option>
                    </select>
                  </Field>
                  {settings.accountType === "Others" && (
                    <Input label="Specify account type" value={settings.otherAccountType} maxLength={80} onChange={(event) => updateText("otherAccountType", event.target.value)} />
                  )}
                  <Input label="UPI ID" value={settings.upiId} maxLength={100} placeholder="company@bank" onChange={(event) => updateText("upiId", event.target.value)} />
                </div>
                <ImageSetting
                  title="UPI QR code"
                  description="Display your payment QR code on printed documents."
                  value={settings.upiQrCode}
                  onChange={(event) => void handleImageChange("upiQrCode", event)}
                  onRemove={() => updateText("upiQrCode", "")}
                />
              </section>

              <div className="grid gap-4 lg:grid-cols-2">
                <Field
                  label="Fleet document expiry warning (days)"
                  helper="Fleet documents expiring within this many days are marked as expiring. Use 0 to show only documents expiring today."
                >
                  <input
                    className={`${inputClassName} h-10 max-w-xs`}
                    type="number"
                    min={0}
                    max={365}
                    step={1}
                    value={settings.docExpiryWarnDays}
                    onChange={(event) => updateValue("docExpiryWarnDays", Number(event.target.value))}
                  />
                </Field>
                <Field label="Default quotation terms and conditions">
                  <textarea
                    className={`${inputClassName} min-h-24 py-2`}
                    rows={3}
                    maxLength={10000}
                    value={settings.quotationTerms}
                    onChange={(event) => updateText("quotationTerms", event.target.value)}
                  />
                </Field>
              </div>
            </SettingsSection>
          )}
        </form>
      )}
    </div>
  );
}
