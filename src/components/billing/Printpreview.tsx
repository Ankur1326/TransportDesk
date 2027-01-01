"use client";

import { useState } from "react";
import type { ComponentType, ReactNode } from "react";
import { ArrowLeft, Loader2, Printer, RefreshCw } from "@/components/icons";
import { Button } from "@/components/Button"
import { TransportTermsPage } from "@/components/print/TransportTermsPage";
import { computeBillingTotals } from "@/lib/calculations/billing";
import { amountToWords } from "@/lib/numberToWords";
import { useCompanySettings } from "@/hooks/useCompanySettings";
import {
  getCompanyAddressLines,
  getCompanyDocumentInfo,
  type CompanySettingsValues,
  type LRFormat,
} from "@/lib/company-settings";
import { LR_FORMAT_META } from "@/lib/lr-formats";
import type { BillingFormValues } from "@/lib/validations/billing";

interface PrintPreviewProps {
  values: BillingFormValues;
  onClose: () => void;
}

/* -------------------------------------------------------------------------- */
/* Copy selection                                                             */
/* -------------------------------------------------------------------------- */

export const ALL_COPY_NAMES = ["LORRY COPY", "CONSIGNEE COPY", "CONSIGNOR COPY", "FILE COPY"] as const;
export type CopyName = (typeof ALL_COPY_NAMES)[number];


const DEFAULT_SELECTED_COPIES: readonly CopyName[] = ["LORRY COPY", "CONSIGNEE COPY"];

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function text(value: unknown) {
  if (value === null || value === undefined || value === "") {
    return "";
  }
  return String(value);
}

function formatDate(value?: string | null | undefined) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-GB");
}

function rupees(value: unknown) {
  const amount = Number(value || 0);
  return amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/* -------------------------------------------------------------------------- */
/* Small Components                                                           */
/* -------------------------------------------------------------------------- */

function SmallLabel({ children }: { children: ReactNode }) {
  return <span className="lr-label">{children}</span>;
}

function LRField({ label, value, className = "" }: { label: string; value?: ReactNode; className?: string }) {
  return (
    <div className={`lr-field ${className}`}>
      <SmallLabel>{label}</SmallLabel>
      <span className="lr-field-value">{value || ""}</span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Single Copy                                                                */
/* -------------------------------------------------------------------------- */

type LorryCopyProps = {
  values: BillingFormValues;
  copyName?: string;
  company: CompanySettingsValues;
  lrFormat: LRFormat;
};

function StructuredBiltyCopy({ values, copyName, company, lrFormat }: LorryCopyProps) {
  const totals = computeBillingTotals(values.charges, values.tax);
  const companyName = company.companyName.trim() || "Your Company";
  const companyAddress = getCompanyAddressLines(company);
  const companyInfo = getCompanyDocumentInfo(company);
  const companyPhones = companyInfo.phones(" / ");
  const thirdPartyBillingLabel = company.thirdPartyBillingLabel.trim() || companyName;
  const tbbAtLabel = company.tbbAtLabel.trim();
  const background = company.lrFormatBackgrounds[lrFormat];
  const shipmentDetails = [
    { label: "Classification", value: text(values.shipment.classification) },
    {
      label: "Declared Value",
      value: values.shipment.declaredValue ? `₹${rupees(values.shipment.declaredValue)}` : "",
    },
    {
      label: "Invoice No. / Date",
      value: [text(values.invoiceNumber), formatDate(values.invoiceDate)].filter(Boolean).join(" · "),
    },
    { label: "E-Way Bill No.", value: text(values.eWayBillNumber) },
    { label: "Valid Until", value: formatDate(values.validUpTo) },
    { label: "Volume", value: text(values.shipment.volume) },
  ].filter(({ value }) => value);

  return (
    <div
      className="lr-page lr-format-structured"
      style={{ backgroundColor: background.backgroundColor }}
    >
      {background.backgroundImage && (
        <div
          className="lr-background"
          aria-hidden="true"
          style={{ backgroundImage: `url("${background.backgroundImage}")` }}
        />
      )}
      <div className="lr-page-content structured-content">
        <header className="structured-header">
          <div className="structured-logo">
            {companyInfo.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={companyInfo.logo} alt={`${companyName} logo`} />
            ) : (
              <span>{companyName.slice(0, 3).toUpperCase()}</span>
            )}
          </div>
          <div className="structured-company">
            {companyInfo.tagline && <p className="structured-tagline">{companyInfo.tagline}</p>}
            <h1>{companyName}</h1>
            {companyAddress.length > 0 && <p>{companyAddress.join(", ")}</p>}
            {company.city.trim() && (
              <p className="structured-jurisdiction">Subject to {company.city.trim()} Jurisdiction</p>
            )}
            {companyInfo.identifiers.length > 0 && (
              <div className="structured-identifiers">
                {companyInfo.identifiers.map(({ key, label, value }) => (
                  <span key={key}><b>{label}:</b> {value}</span>
                ))}
              </div>
            )}
          </div>
          <div className="structured-contact">
            {companyPhones && <span>{companyPhones}</span>}
            {companyInfo.email && <span>{companyInfo.email}</span>}
            {companyInfo.website && <span>{companyInfo.website}</span>}
          </div>
        </header>

        <section className="structured-meta" aria-label="Bilty details">
          {[
            { label: "Bilty No.", value: text(values.consignmentNumber), prominent: true },
            { label: "LR Date", value: formatDate(values.cnsDate || values.bookingDate) },
            { label: "Booking Date", value: formatDate(values.bookingDate) },
            { label: "From", value: text(values.from.location) },
            { label: "To", value: text(values.to.location) },
            { label: "Vehicle No.", value: text(values.vehicleNumber) },
            { label: "Transport Mode", value: text(values.vehicle.transportMode) },
            { label: "Segment", value: text(values.segment) },
            { label: "Load Type", value: text(values.loadType) },
            { label: "Delivery Office", value: text(values.vehicle.deliveryBranch || values.to.branch || values.to.location) },
            { label: "Delivery State", value: text(values.to.state) },
            { label: "Delivery GSTIN", value: text(values.to.gstin) },
            { label: "Risk", value: "Owner's Risk" },
            { label: "Payment Type", value: text(values.payment.type) },
            { label: "Payment Status", value: text(values.payment.status) },
            { label: "GST Payable By", value: text(values.payment.billingParty) },
          ].map(({ label, value, prominent }) => (
            <div className={`structured-meta-cell${prominent ? " is-prominent" : ""}`} key={label}>
              <span>{label}</span>
              <strong>{value || "—"}</strong>
            </div>
          ))}
        </section>

        <section className="structured-parties" aria-label="Consignor, consignee, and insurance">
          {[
            { title: "Consignor", party: values.consignor },
            { title: "Consignee", party: values.consignee },
          ].map(({ title, party }) => (
            <article className="structured-panel structured-party" key={title}>
              <h2>{title}</h2>
              <div className="structured-panel-body">
                <strong className="structured-party-name">{text(party.name) || "—"}</strong>
                {party.address && <span>{party.address}</span>}
                {[text(party.city), text(party.state), text(party.pincode)].filter(Boolean).length > 0 && (
                  <span>{[text(party.city), text(party.state), text(party.pincode)].filter(Boolean).join(", ")}</span>
                )}
                {party.gstin && <span><b>GSTIN:</b> {party.gstin}</span>}
                {party.mobile && <span><b>Mobile:</b> {party.mobile}</span>}
              </div>
            </article>
          ))}
          <article className="structured-panel structured-insurance">
            <h2>Insurance</h2>
            <div className={`structured-panel-body${values.insurance.required ? "" : " is-uninsured"}`}>
              {values.insurance.required ? (
                <>
                  <strong>{[text(values.insurance.company), text(values.from.location)].filter(Boolean).join(", ") || "Insured"}</strong>
                  {values.insurance.riskType && <span>{values.insurance.riskType}</span>}
                  {values.insurance.policyNumber && <span><b>Policy No.:</b> {values.insurance.policyNumber}</span>}
                  {values.insurance.date && <span><b>Date:</b> {formatDate(values.insurance.date)}</span>}
                  {values.insurance.amount ? <span><b>Amount:</b> ₹{rupees(values.insurance.amount)}</span> : null}
                </>
              ) : (
                <strong>Insurance details is not available or not insured.</strong>
              )}
            </div>
          </article>
        </section>

        <section className="structured-main">
          <div className="structured-shipment">
            <table className="structured-shipment-table">
              <thead>
                <tr>
                  <th>Sr. No.</th>
                  <th>Product / Material</th>
                  <th>Packing Type</th>
                  <th>Packages</th>
                  <th>Actual Weight</th>
                  <th>Charge Weight</th>
                </tr>
              </thead>
              <tbody>
                <tr className="structured-item-row">
                  <td>1</td>
                  <td>{text(values.shipment.description) || "—"}</td>
                  <td>{text(values.shipment.packing) || "—"}</td>
                  <td>{text(values.shipment.packages) || "—"}</td>
                  <td>{text(values.shipment.actualWeight) || "—"}</td>
                  <td>{text(values.shipment.chargeWeight) || "—"}</td>
                </tr>
              </tbody>
            </table>
            {shipmentDetails.length > 0 && (
              <div className="structured-shipment-details">
                {shipmentDetails.map(({ label, value }) => (
                  <div className="structured-detail" key={label}>
                    <span>{label}</span>
                    <strong>{value}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>

          <aside className="structured-charges">
            {values.charges.printHidden ? (
              <div className="structured-to-bill">Freight: To be billed</div>
            ) : (
              <>
                <h2>Freight Charges</h2>
                <div className="structured-charge-table">
                  {totals.lineItems.map((line, index) => (
                    <div className="structured-charge-row" key={`${line.label}-${index}`}>
                      <span>{line.label}</span>
                      <strong>₹{rupees(line.amount)}</strong>
                    </div>
                  ))}
                  <div className="structured-charge-row is-subtotal">
                    <span>Subtotal</span>
                    <strong>₹{rupees(totals.subtotal)}</strong>
                  </div>
                  <div className="structured-charge-row">
                    <span>GST ({totals.gstPercentage}%)</span>
                    <strong>₹{rupees(totals.gstAmount)}</strong>
                  </div>
                  <div className="structured-grand-total">
                    <strong>Total</strong>
                    <strong>₹{rupees(totals.grandTotal)}</strong>
                  </div>
                </div>
                <div className="structured-amount-words">
                  <span>Amount in words</span>
                  <strong>{amountToWords(totals.grandTotal)}</strong>
                </div>
              </>
            )}
            <div className="structured-basis">
              <h2>Basis of Booking</h2>
              <div className="structured-basis-options">
                <span>{values.payment.type === "To Pay" ? "☑" : "☐"} To Pay</span>
                <span>
                  {values.payment.type === "TBB at" ? "☑" : "☐"} TBB AT{tbbAtLabel ? ` ${tbbAtLabel}` : ""}
                </span>
                <span>{values.payment.type === "Paid" ? "☑" : "☐"} Paid</span>
                <span>
                  MR No.: {text(values.payment.mrNumber) || "________"}
                  {values.payment.mrDate ? ` · ${formatDate(values.payment.mrDate)}` : ""}
                </span>
              </div>
              <div className="structured-gst-payable">
                <strong>GST Payable By</strong>
                <div className="structured-gst-payable-options">
                  <span>{values.payment.billingParty === "Consignor" ? "☑" : "☐"} Consignor</span>
                  <span>{values.payment.billingParty === "Consignee" ? "☑" : "☐"} Consignee</span>
                  <span>
                    {values.payment.billingParty === "Third Party" ? "☑" : "☐"} {thirdPartyBillingLabel}
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </section>

        <section className="structured-acknowledgement" aria-label="Acknowledgement">
          <strong>Space for Acknowledgement</strong>
          <span>Date: {formatDate(values.bookingDate)}</span>
          <span>
            Expected Delivery Date: {formatDate(values.vehicle.expectedDeliveryDate) || "_____________"}
          </span>
          <span>Consignor&apos;s Signature __________</span>
          <span>Signature / Stamp __________</span>
        </section>

        <footer className="structured-footer">
          <section className="structured-footer-panel">
            <h2>Bank Details</h2>
            <span>{companyName}</span>
            {company.bankName && <span>{company.bankName}{company.bankBranch ? `, ${company.bankBranch}` : ""}</span>}
            {company.accountHolderName && <span><b>A/c Holder:</b> {company.accountHolderName}</span>}
            {company.accountNumber && <span><b>A/c No.:</b> {company.accountNumber}</span>}
            {company.ifscCode && <span><b>IFSC:</b> {company.ifscCode}</span>}
            {company.upiId && <span><b>UPI:</b> {company.upiId}</span>}
            {company.upiQrCode && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="structured-bank-qr" src={company.upiQrCode} alt="UPI payment QR code" />
            )}
          </section>
          <section className="structured-footer-panel">
            <h2>Remarks</h2>
            {values.remarks && <p>{values.remarks}</p>}
          </section>
          <section className="structured-footer-panel structured-signature">
            {companyInfo.signature && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={companyInfo.signature} alt="Authorized signature" />
            )}
            <strong>For {companyName}</strong>
            <span className="structured-staff-signature">Signature of Staff __________</span>
            <span>Staff Identification No. __________</span>
            {copyName && <span className="structured-copy-name">{copyName}</span>}
          </section>
        </footer>
        <div className="structured-terms">
          {company.lrTerms || (
            <>
              <span>
                We hereby confirm that particulars of goods packed &amp; declared in invoice are same. Packing of the
                consignment was done under the supervision. We have read the terms &amp; conditions printed on the
                face &amp; overleaf of the consignment note.
              </span>{" "}
              <span>
                Amount of GST is provisional; actual amount shall be as per received money. Freight is payable by the
                consignor or consignee at the time of delivery.
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function DefaultLorryCopy({ values, copyName, company, lrFormat }: LorryCopyProps) {
  const totals = computeBillingTotals(values.charges, values.tax);
  const segment = String(values.segment);
  const companyName = company.companyName.trim() || "Your Company";
  const thirdPartyBillingLabel = company.thirdPartyBillingLabel.trim() || companyName;
  const tbbAtLabel = company?.tbbAtLabel?.trim();
  const companyAddress = getCompanyAddressLines(company);
  const companyInfo = getCompanyDocumentInfo(company);
  const companyPhones = companyInfo.phones(" / ");
  const background = company.lrFormatBackgrounds[lrFormat];
  return (
    <div
      className={`lr-page lr-format-${lrFormat}`}
      style={{ backgroundColor: background.backgroundColor }}
    >
      {background.backgroundImage && (
        <div
          className="lr-background"
          aria-hidden="true"
          style={{ backgroundImage: `url("${background.backgroundImage}")` }}
        />
      )}
      {company.city.trim() && (
        <div className="lr-jurisdiction">Subject to {company.city.trim()} Jurisdiction</div>
      )}
      <div className="lr-page-content">
      {/* ================================================================== */}
      {/* HEADER                                                             */}
      {/* ================================================================== */}
      <div className="lr-header">
        {/* COMPANY INFORMATION */}
        <div className="lr-company-section">
          <div className="lr-company-top">
            <div className="lr-logo">
              {companyInfo.logo ? (
                <img src={companyInfo.logo} alt={`${companyName} logo`} className="h-[60px] w-[60px] object-contain" />
              ) : (
                <span className="text-center text-[10px] font-bold">{companyName.slice(0, 3).toUpperCase()}</span>
              )}
            </div>
            <div className="lr-company-details">
              <div className="lr-company-name !tracking-tight">{companyName}</div>
              {companyInfo.tagline && <div className="text-[11px] font-medium italic leading-tight">{companyInfo.tagline}</div>}
              <div className="text-[13.4px]">
                {companyAddress.length > 0 && (
                  <div className="leading-tight tracking-tighter">
                    {companyAddress.map((line, index) => (
                      <div key={index} className="font-semibold">{line}</div>
                    ))}
                  </div>
                )}
                <div className="leading-tight tracking-tighter">
                  {companyPhones && <span className="font-semibold">Mob.: {companyPhones} </span>}
                  {companyInfo.email && <span className="font-semibold">Email: {companyInfo.email}</span>}
                  {companyInfo.website && <span className="font-semibold"> · {companyInfo.website}</span>}
                </div>
              </div>
            </div>
          </div>
          {companyInfo.identifiers.length > 0 && (
            <div className="lr-registration flex w-fit max-w-full flex-wrap gap-x-5">
              {companyInfo.identifiers.map((item) => (
                <div key={item.key} className="flex flex-col">
                  <span>{item.label}</span>
                  <span>{item.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* FROM / TO */}
        <div className="lr-route-section relative">
          <div className="lr-route-row">
            <div className="lr-route-title">FROM</div>
            <div className="lr-route-value">{text(values.from.location)}</div>
          </div>

          <div className="lr-route-row">
            <div className="lr-route-title">TO</div>
            <div className="lr-route-value">{text(values.to.location)}</div>
          </div>

          <div className="lr-delivery-office">
            <SmallLabel>Address of Delivery Office</SmallLabel>
            <div className="lr-handwriting">
              {text(values.to.branch || values.to.location)}
              {values.to.state ? `, ${text(values.to.state)}` : ""}
            </div>
            <div className="lr-mini-row absolute bottom-4 ">
              <span>State :</span>
              <span>{text(values.to.state)}</span>
            </div>
            <div className="lr-mini-row  absolute bottom-1">
              <span>GSTIN :</span>
              <span>{text(values.to.gstin)}</span>
            </div>
          </div>
        </div>

        {/* SEGMENTS */}
        <div className="lr-segment-section">
          <div className="lr-segment-title">SEGMENTS</div>
          {/* "FTL", "LTL", "SUN", "ODC", "MM", "SAARC", "Other" */}
          <div className="lr-segment-options">
            <span className={segment === "FTL" ? "active" : ""}>FTL</span>
            <span className={segment === "LTL" ? "active" : ""}>LTL</span>
            <span className={segment === "SUN" ? "active" : ""}>SUN</span>
            <span className={segment === "ODC" ? "active" : ""}>ODC</span>
            <span className={segment === "MM" ? "active" : ""}>MM</span>
            <span className={segment === "SAARC" ? "active" : ""}>SAARC</span>
            <span className={segment === "Other" ? "active" : ""}>Other</span>
          </div>

          <div className="lr-segment-info">
            <b>Load Type:</b> {text(values.loadType)}
          </div>
          <div className="lr-segment-info">
            <b>Risk:</b> Owner&apos;s Risk
          </div>
          {/* <div className="lr-segment-info">
            <b>Vehicle:</b> {text(values.vehicleNumber)}
          </div> */}
          {/* <div className="lr-segment-info">
            <b>Mode:</b> {text(values.vehicle.transportMode)}
          </div> */}
          <div className="leading-tighter">
            <div className="lr-bank-title lr-segment-title">BANK DETAILS</div>
            <div className="font-semibold tracking-tight text-[12px] pl-1">{companyName}</div>
            {company.accountHolderName && <div className="font-semibold tracking-tight text-[12px] pl-1">A/c Holder: {company.accountHolderName}</div>}
            {company.bankName && <div className="font-semibold tracking-tight text-[12px] pl-1">{company.bankName}{company.bankBranch ? `, ${company.bankBranch}` : ""}</div>}
            {(company.ifscCode || company.accountNumber) && (
              <div className="font-semibold tracking-tight text-[12px] pl-1">
                {company.ifscCode && `IFSC: ${company.ifscCode}`}
                {company.ifscCode && company.accountNumber && " · "}
                {company.accountNumber && `A/c No.: ${company.accountNumber}`}
              </div>
            )}
            {company.upiId && <div className="font-semibold tracking-tight text-[12px] pl-1">UPI: {company.upiId}</div>}
            {company.upiQrCode && <img src={company.upiQrCode} alt="UPI payment QR code" className="ml-1 mt-1 h-12 w-12 object-contain" />}
          </div>
        </div>
      </div>

      {/* ================================================================== */}
      {/* MAIN CONTENT                                                       */}
      {/* ================================================================== */}
      <div className="lr-content ">
        {/* LEFT / MAIN AREA */}
        <div className="lr-main">
          {/* CONSIGNOR / CONSIGNEE */}
          <div className="lr-parties">
            <div className="lr-party">
              {/* <div className="lr-ack-banner">SPACE FOR ACKNOWLEDGEMENT</div> */}
              {/* <div className="lr-ack-footer"> */}
              {/* <div className="lr-copy-date">Date: {formatDate(values.bookingDate)}</div> */}
              {/* <div className="lr-copy-sign">Signature / Stamp</div> */}
              {/* </div> */}
              <div className="lr-ack-banner">CONSIGNOR</div>
              <div className="lr-party-content">
                <SmallLabel>Address</SmallLabel>
                <div className="lr-party-name">{text(values.consignor.name)}</div>
                <div className="lr-party-address">{text(values.consignor.address)}</div>
                <div className="lr-party-address">
                  {text(values.consignor.city)}
                  {values.consignor.state ? `, ${text(values.consignor.state)}` : ""}
                </div>
                <div className="lr-party-detail !text-[15px] !font-normal">GSTIN: {text(values.consignor.gstin)}</div>
                <div className="lr-party-detail">Mobile: {text(values.consignor.mobile)}</div>
              </div>
            </div>

            <div className="lr-party">
              <div className="lr-ack-banner">CONSIGNEE</div>
              <div className="lr-party-content">
                <SmallLabel>Address</SmallLabel>
                <div className="lr-party-name">{text(values.consignee.name)}</div>
                <div className="lr-party-address">{text(values.consignee.address)}</div>
                <div className="lr-party-address">
                  {text(values.consignee.city)}
                  {values.consignee.state ? `, ${text(values.consignee.state)}` : ""}
                </div>
                <div className="lr-party-detail !text-[15px] !font-normal">GSTIN: {text(values.consignee.gstin)}</div>
                <div className="lr-party-detail">Mobile: {text(values.consignee.mobile)}</div>
              </div>
            </div>
          </div>

          {/* SHIPMENT TABLE */}
          <div className="lr-shipment">
            <div className="lr-shipment-body">
              {/* LEFT COLUMN */}
              <div className="lr-shipment-left">
                {/* Row 1: Pkgs / Packing / Private Mark */}
                <div className="lr-row-one">
                  <div className="lr-row-one-cell">
                    <LRField label="Pkgs." value={text(values.shipment.packages)} />
                  </div>
                  <div className="lr-row-one-cell">
                    <LRField label="Packing" value={text(values.shipment.packing)} />
                  </div>
                  <div className="lr-row-one-cell">
                    <LRField label="Private Mark" value="" />
                  </div>
                </div>

                {/* Row 2: Declared Value / Invoice No. / Volume */}
                <div className="lr-shipment-row row-two">
                  <LRField label="Declared Value" value={text("₹" + values.shipment.declaredValue ? values.shipment.declaredValue : 0)} />
                  <LRField
                    label="Invoice No."
                    value={[text(values.invoiceNumber), values.invoiceDate ? formatDate(values.invoiceDate) : ""]
                      .filter(Boolean)
                      .join("  •  ")}
                  />
                  <LRField label="Volume LxBxH - CFT" value={text(values.shipment.volume)} />
                </div>

                {/* Row 3: E-Way Bill / Valid upto */}
                <div className="lr-shipment-row row-three">
                  <LRField label="E-Way Bill No." value={text(values.eWayBillNumber)} />
                  <LRField label="Valid upto" value={formatDate(values.validUpTo)} />
                </div>

                {/* Terms / Description / Classification */}
                <div className="lr-bottom-row-left">
                  <div className="lr-terms-cell relative">
                    <div className="lr-terms-text ">
                      {company.lrTerms || "We hereby confirm that particulars of goods packed & declared in invoice are same. Packing of the consignment was done under the supervision. We have read the terms & conditions printed on the face & overleaf of the consignment note."}
                    </div>
                    <div className="lr-terms-caption">Description of the goods as declared by Consignor</div>

                    <div className="absolute bottom-0 left-0 w-full flex justify-between items-center px-2 py-1">
                      <div className="lr-copy-sign absolute right-0 bottom-13 w-full text-end pt-32">Consignor&apos;s Signature &nbsp;</div>
                      <div className="lr-copy-date border-t border-black w-full pt-3 absolute bottom-3 left-0">&nbsp; Expected Delivery Date: {values.vehicle.expectedDeliveryDate ? formatDate(values.vehicle.expectedDeliveryDate) : "_____________"}</div>
                    </div>
                  </div>

                  <div className="lr-description-cell">
                    <div className="lr-description-inner">
                      <div className="lr-classification-block">
                        <SmallLabel>Classification of Goods</SmallLabel>
                        <div className="lr-goods-value">{text(values.shipment.classification)}</div>
                      </div>
                      <div className="lr-goods-block">
                        <SmallLabel>Description of Goods</SmallLabel>
                        <div className="lr-goods-value">{text(values.shipment.description)}</div>
                      </div>
                    </div>
                    {copyName && (
                      <div className="lr-copy-name-row">
                        <div className="lr-copy-name">{copyName}</div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN */}
              <div className="lr-shipment-right">
                <div className="lr-cns-vehicle-top">
                  {/* CNS No. and CNS Date now stacked together in a single column */}
                  <div className="lr-cns-cell">
                    <div className="lr-cns-top">
                      <div className="lr-vertical-title lr-cns-label">CNS NO.</div>
                      <strong className="lr-cns-number">{text(values.consignmentNumber)}</strong>
                    </div>
                    <div className="lr-cns-date-row">
                      <span className="lr-label">CNS Date</span>
                      <strong>{formatDate(values.cnsDate)}</strong>
                    </div>
                  </div>

                  <div className="lr-vehicle-cell">
                    <div className="lr-vertical-title lr-cns-label">VEHICLE NO.</div>
                    <strong className="lr-vehicle-number">{text(values.vehicleNumber)}</strong>
                  </div>
                </div>

                <div className="lr-actual-charged-row">
                  <LRField label="Actual Wt." value={`${text(values.shipment.actualWeight)}`} />
                  <LRField label="Charged Wt. as agreed" value={`${text(values.shipment.chargeWeight)}`} />
                </div>

                <div className="lr-ack-cell">
                  <div className="lr-insurance-row">
                    <div className="lr-field">
                      <SmallLabel>Insurance Company Name &amp; Place</SmallLabel>
                      <span className="lr-field-value">
                        {values.insurance.required
                          ? [text(values.insurance.company), text(values.from.location)].filter(Boolean).join(", ")
                          : "Not Insured"}
                      </span>
                    </div>
                    <div className="lr-field">
                      <SmallLabel>Policy No. &amp; Date</SmallLabel>
                      <span className="lr-field-value">
                        {values.insurance.required
                          ? [text(values.insurance.policyNumber), formatDate(values?.insurance?.date)].filter(Boolean).join("  •  ")
                          : ""}
                      </span>
                    </div>
                  </div>
                  <div className="lr-ack-banner">SPACE FOR ACKNOWLEDGEMENT</div>
                  <div className="lr-ack-footer">
                    <div className="lr-copy-date">Date: {formatDate(values.bookingDate)}</div>
                    <div className="lr-copy-sign">Signature / Stamp</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT CHARGES */}
        <div className="lr-charges">
          {values.charges.printHidden ? (
            <div className="text-center text-[16px] py-22 border-b border-b-black">
              <span>Freight: To be billed</span>
              {/* <span /> */}
            </div>
          ) : (
            <>
              <div className="lr-charge-header">
                <span>Particulars</span>
                <span>Amount in Rs.</span>
              </div>
              {totals.lineItems.map((line, index) => (
                <div className="lr-charge-row" key={`${line.label}-${index}`}>
                  <span>{line.label}</span>
                  <span>{rupees(line.amount)}</span>
                </div>
              ))}
              <div className="lr-charge-row lr-subtotal">
                <strong>SUB TOTAL</strong>
                <strong>{rupees(totals.subtotal)}</strong>
              </div>
              <div className="lr-charge-row">
                <span>GST Charges @ {totals.gstPercentage}%</span>
                <span>{rupees(totals.gstAmount)}</span>
              </div>
              <div className="lr-grand-total">
                <strong>GRAND TOTAL</strong>
                <strong>{rupees(totals.grandTotal)}</strong>
              </div>

              <div className="lr-amount-words">
                <SmallLabel>Amt. in Words</SmallLabel>
                <div>{amountToWords(totals.grandTotal)}</div>
              </div>
            </>
          )}
          {/* <div className="lr-charge-row">
            <span>COD Charges</span>
            <span>{rupees(values.charges.codCharges)}</span>
          </div> */}

          <div className="lr-basis">
            <SmallLabel>Basis of Booking</SmallLabel>
            <div className="lr-checkbox-row">
              <span>{values.payment.type === "To Pay" ? "☑" : "☐"} 1. To Pay</span>
              <span>{values.payment.type === "TBB at" ? "☑" : "☐"} 2. TBB AT{tbbAtLabel ? ` ${tbbAtLabel}` : ""}</span>
            </div>
            <div className="lr-checkbox-row">
              <span>{values.payment.type === "Paid" ? "☑" : "☐"} 3. Paid</span>
              <span>MR No. ______</span>
            </div>
          </div>

          <div className="lr-gst-payable">
            <SmallLabel>GST Payable by</SmallLabel>
            <div className="lr-checkbox-row">
              <span>{values.payment.billingParty === "Consignor" ? "☑" : "☐"} Consignor</span>
              <span>{values.payment.billingParty === "Consignee" ? "☑" : "☐"} Consignee</span>
              <span>{values.payment.billingParty === "Third Party" ? "☑" : "☐"} {thirdPartyBillingLabel}</span>
            </div>
          </div>

          <div className="lr-authorized relative">
            <div className="lr-terms-text ">
              {company.lrTerms || "Amount of GST is provisional; actual amount shall be as per received money. Freight is payable by the consignor or consignee at the time of delivery."}
            </div>
            <div className="lr-authorized-space">
              {companyInfo.signature && <img src={companyInfo.signature} alt="Authorized signature" className="ml-auto max-h-14 max-w-36 object-contain" />}
            </div>
            <strong>For {companyName}</strong>
            {/* <div className="lr-authorized-line" /> */}
            <div className="lr-copy-sign absolute left-2 bottom-8 w-full text-start">Signature of Staff___________________</div>

            <div className="lr-copy-sign">Staff Identification No.__________________</div>
          </div>
        </div>
      </div>

      {/* ================================================================== */}
      {/* FOOTER                                                             */}
      {/* ================================================================== */}
      <div className="lr-footer">
        <div className="lr-footer-text">
          {company.lrTerms || "Goods carried at owner’s risk unless otherwise agreed. Claims are subject to the company’s terms and conditions."}
        </div>
        {copyName && <strong>{copyName}</strong>}
      </div>
      </div>
    </div>
  );
}

const LR_FORMAT_RENDERERS: Partial<Record<LRFormat, ComponentType<LorryCopyProps>>> = {
  structured: StructuredBiltyCopy,
};

export function LorryCopy(props: LorryCopyProps) {
  const Renderer = LR_FORMAT_RENDERERS[props.lrFormat] ?? DefaultLorryCopy;
  return <Renderer {...props} />;
}

type LorryCopySetProps = {
  copies: readonly (string | undefined)[];
  values: BillingFormValues;
  company: CompanySettingsValues;
  lrFormat: LRFormat;
  pairTwoCopies?: boolean;
};

export function LorryCopySet({ copies, values, company, lrFormat, pairTwoCopies = true }: LorryCopySetProps) {
  if (pairTwoCopies && copies.length === 2) {
    return (
      <div className="lr-copy-pair">
        {copies.map((copyName, index) => (
          <div className="lr-copy-slot" key={copyName ?? `single-${index}`}>
            <LorryCopy values={values} copyName={copyName} company={company} lrFormat={lrFormat} />
          </div>
        ))}
      </div>
    );
  }

  return copies.map((copyName, index) => (
    <LorryCopy
      key={copyName ?? `single-${index}`}
      values={values}
      copyName={copyName}
      company={company}
      lrFormat={lrFormat}
    />
  ));
}

/* -------------------------------------------------------------------------- */
/* PRINT PREVIEW                                                              */
/* -------------------------------------------------------------------------- */

export function PrintPreview({ values, onClose }: PrintPreviewProps) {
  // Which copies the user wants printed — all four are selected by default.
  const [selectedCopies, setSelectedCopies] = useState<Set<CopyName>>(new Set(DEFAULT_SELECTED_COPIES));
  const [attachTerms, setAttachTerms] = useState(true);
  const { settings, isLoading, error, reload } = useCompanySettings();

  function toggleCopy(name: CopyName) {
    setSelectedCopies((prev) => {
      const next = new Set(prev);
      if (next.has(name)) {
        next.delete(name);
      } else {
        next.add(name);
      }
      return next;
    });
  }

  function selectAll() {
    setSelectedCopies(new Set(ALL_COPY_NAMES));
  }

  function selectNone() {
    setSelectedCopies(new Set());
  }

  const copiesToRender = ALL_COPY_NAMES.filter((name) => selectedCopies.has(name));
  const hasSelection = copiesToRender.length > 0;

  return (
    <div className="lr-preview">
      {/* TOOLBAR — hidden on print */}
      <div className="lr-toolbar print:hidden">
        <Button variant="ghost" size="sm" onClick={onClose}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Edit
        </Button>

        {/* COPY SELECTOR — choose which copies get printed */}
        <div className="lr-copy-selector">
          <span className="rounded-full bg-brand-50 px-2.5 py-1 font-semibold text-brand-800" aria-live="polite">
            {isLoading ? "Loading LR format…" : error ? "LR format unavailable" : `${LR_FORMAT_META[settings.lrFormat].name} format`}
          </span>
          <span className="lr-copy-selector-label">Copies:</span>
          {ALL_COPY_NAMES.map((name) => (
            <label key={name} className="lr-copy-option">
              <input
                type="checkbox"
                checked={selectedCopies.has(name)}
                onChange={() => toggleCopy(name)}
              />
              <span>{name}</span>
            </label>
          ))}
          <button type="button" className="lr-copy-quick-action" onClick={selectAll}>
            All
          </button>
          <button type="button" className="lr-copy-quick-action" onClick={selectNone}>
            None
          </button>
          <label className="lr-copy-option border border-neutral-300 bg-white px-2.5 py-1.5">
            <input
              type="checkbox"
              checked={attachTerms}
              onChange={(event) => setAttachTerms(event.target.checked)}
            />
            <span>Include terms &amp; conditions</span>
          </label>
        </div>

        <Button variant="primary" size="sm" onClick={() => window.print()} disabled={!hasSelection || isLoading || Boolean(error)}>
          <Printer className="h-4 w-4" aria-hidden="true" />
          Print / Save as PDF
        </Button>
      </div>

      {/* DOCUMENT — only the copies the user selected are rendered / printed */}
      <div className="lr-document">
        {isLoading ? (
          <div className="lr-no-selection print:hidden" role="status">
            <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin" aria-hidden="true" />
            Loading saved LR format…
          </div>
        ) : error ? (
          <div className="lr-no-selection print:hidden" role="alert">
            <p>Could not load the saved LR format: {error}</p>
            <Button className="mt-3" size="sm" onClick={reload}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </Button>
          </div>
        ) : hasSelection ? (
          <>
            <LorryCopySet
              copies={copiesToRender}
              values={values}
              company={settings}
              lrFormat={settings.lrFormat}
              pairTwoCopies={settings.biltyPrintLayout === "paired-portrait"}
            />
            {attachTerms && (
              <TransportTermsPage
                companyCity={settings.city}
                orientation={
                  copiesToRender.length === 2 && settings.biltyPrintLayout === "paired-portrait"
                    ? "portrait"
                    : "landscape"
                }
              />
            )}
          </>
        ) : (
          <div className="lr-no-selection print:hidden">
            Select at least one copy above to preview and print it.
          </div>
        )}
      </div>

      <LRStyles />
    </div>
  );
}

/**
 * The LR sheet's stylesheet as a plain <style> tag (not styled-jsx): styled-jsx
 * only injects its CSS on the client in the App Router, and the PDF is rendered
 * from server HTML with JavaScript switched off.
 */
export const LR_CSS = `
        * {
          box-sizing: border-box;
        }

        /* ============================================================= */
        /* PREVIEW SHELL                                                  */
        /* ============================================================= */

        .lr-preview {
          min-height: 100vh;
          background: #e5e7eb;
          color: #111;
          font-family: Arial, Helvetica, sans-serif;
        }

        .lr-toolbar {
          position: sticky;
          top: 0;
          z-index: 100;
          min-height: 60px;
          padding: 10px 20px;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          background: #fff;
          border-bottom: 1px solid #d1d5db;
        }

        /* ============================================================= */
        /* COPY SELECTOR                                                  */
        /* ============================================================= */

        .lr-copy-selector {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 12px;
          font-size: 12px;
        }

        .lr-copy-selector-label {
          font-weight: 700;
          color: #374151;
          text-transform: uppercase;
          letter-spacing: 0.4px;
          font-size: 11px;
        }

        .lr-copy-option {
          display: flex;
          align-items: center;
          gap: 5px;
          font-weight: 600;
          color: #26314a;
          cursor: pointer;
          user-select: none;
        }

        .lr-copy-option input[type="checkbox"] {
          width: 14px;
          height: 14px;
          accent-color: #16213e;
          cursor: pointer;
        }

        .lr-copy-quick-action {
          border: 1px solid #d1d5db;
          background: #f9fafb;
          color: #374151;
          font-size: 11px;
          font-weight: 700;
          padding: 3px 9px;
          border-radius: 4px;
          cursor: pointer;
        }

        .lr-copy-quick-action:hover {
          background: #eef0f2;
        }

        .lr-no-selection {
          max-width: 13in;
          margin: 40px auto;
          padding: 24px;
          text-align: center;
          background: #fff;
          border: 1px dashed #9ca3af;
          border-radius: 6px;
          color: #6b7280;
          font-size: 13px;
          font-weight: 600;
        }

        .lr-document {
          padding: 10px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 20px;
        }

        .lr-copy-pair {
          page: lr-pair;
          width: 210mm;
          height: 297mm;
          display: grid;
          grid-template-columns: 1fr;
          grid-template-rows: repeat(2, 1fr);
          gap: 0;
          overflow: hidden;
          background: #fff;
          margin: 0;
          padding: 0;
        }

        .lr-copy-slot {
          width: 210mm;
          height: 148.5mm;
          position: relative;
          overflow: hidden;
          margin: 0;
          padding: 0;
        }

        .lr-copy-slot .lr-page {
          page: auto;
          width: 287mm;
          min-width: 287mm;
          height: 200mm;
          transform: scale(0.7317073171, 0.7425);
          transform-origin: top left;
        }

        /* ============================================================= */
        /* PAGE                                                           */
        /* Sized to match the A4 landscape printable area (297mm x       */
        /* 210mm) minus a 5mm margin on every side: 287mm x 200mm.       */
        /* Kept identical on screen so the preview matches the printout. */
        /* ============================================================= */

        .lr-page {
  width: 287mm;
  height: 200mm;
  background: #fff;
  color: #1a1a2e;
  position: relative;
  font-family: "Segoe UI", Arial, Helvetica, sans-serif;
  font-size: 12.5px;
  line-height: 1.22;
  letter-spacing: 0.2px;
  display: flex;
  flex-direction: column;
}

.lr-page-content {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  border: 1.5px solid #16213e;
}

        .lr-background {
          position: absolute;
          z-index: 0;
          inset: 0;
          background-position: center;
          background-repeat: no-repeat;
          background-size: cover;
          opacity: 0.1;
          pointer-events: none;
        }

        .lr-page > :not(.lr-background) {
          position: relative;
          z-index: 1;
        }

        /* ---------------------------------------------------------------- */
        /* EXECUTIVE — navy band, gold accents                               */
        /* ---------------------------------------------------------------- */
        .lr-page.lr-format-executive {
          font-family: "Segoe UI", Arial, Helvetica, sans-serif;
        }

        .lr-format-executive .lr-page-content {
          border: 2px solid #0b1f3a;
        }

        .lr-format-executive .lr-header {
          grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
        }

        .lr-format-executive .lr-company-section {
          grid-column: 1 / -1;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          padding: 8px 14px;
          border-right: 0;
          border-bottom: 3px solid #b8893b;
          background: linear-gradient(100deg, #0b1f3a 0%, #15335d 100%);
          color: #e8edf5;
        }

        .lr-format-executive .lr-company-top {
          align-items: center;
          margin-bottom: 0;
        }

        .lr-format-executive .lr-logo {
          width: 58px;
          height: 58px;
          min-width: 58px;
          padding: 3px;
          border-radius: 6px;
          border: 1px solid #b8893b;
          background: #fff;
          color: #0b1f3a;
        }

        .lr-format-executive .lr-company-details *:not(.lr-company-name) {
          color: #e8edf5;
        }

        .lr-format-executive .lr-company-name {
          color: #e6c17a;
          font-size: 22px;
          letter-spacing: 0.8px;
        }

        .lr-format-executive .lr-registration {
          width: auto;
          margin: 0;
          padding: 0;
          color: #e6c17a;
        }

        .lr-format-executive .lr-route-section {
          border-right: 1px solid #0b1f3a;
        }

        .lr-format-executive .lr-route-title {
          background: #f6ecd6;
          color: #0b1f3a;
        }

        .lr-format-executive .lr-segment-section {
          border-right: 0;
        }

        .lr-format-executive .lr-segment-title,
        .lr-format-executive .lr-vertical-title,
        .lr-format-executive .lr-charge-header,
        .lr-format-executive .lr-ack-banner {
          background: #0b1f3a;
          letter-spacing: 1.2px;
        }

        .lr-format-executive .lr-ack-banner {
          border-bottom: 2px solid #b8893b;
        }

        .lr-format-executive .lr-content {
          grid-template-columns: 72% 28%;
        }

        .lr-format-executive .lr-label {
          color: #8a7547;
        }

        .lr-format-executive .lr-party-name,
        .lr-format-executive .lr-route-value,
        .lr-format-executive .lr-charge-row > *:last-child,
        .lr-format-executive .lr-subtotal strong {
          color: #0b1f3a;
        }

        .lr-format-executive .lr-cns-number,
        .lr-format-executive .lr-copy-name {
          color: #9a6f1f;
        }

        .lr-format-executive .lr-segment-options .active {
          color: #9a6f1f;
          text-decoration-color: #b8893b;
        }

        .lr-format-executive .lr-subtotal {
          background: #f6ecd6;
        }

        .lr-format-executive .lr-grand-total {
          background: linear-gradient(90deg, #b8893b, #d9ae5a);
          color: #0b1f3a;
          font-weight: 900;
        }

        /* ---------------------------------------------------------------- */
        /* MINIMAL — hairlines, light headings                               */
        /* ---------------------------------------------------------------- */
        .lr-page.lr-format-minimal {
          color: #0f172a;
          font-family: "Inter", "Segoe UI", Arial, Helvetica, sans-serif;
          letter-spacing: 0;
        }

        .lr-format-minimal .lr-page-content {
          border: 1px solid #cbd5e1;
        }

        .lr-format-minimal * {
          border-color: #cbd5e1 !important;
        }

        .lr-format-minimal .lr-company-name {
          color: #0f172a;
          font-weight: 800;
          letter-spacing: 0.2px;
        }

        .lr-format-minimal .lr-segment-title,
        .lr-format-minimal .lr-vertical-title,
        .lr-format-minimal .lr-ack-banner,
        .lr-format-minimal .lr-charge-header {
          background: #f1f5f9;
          color: #334155;
          font-weight: 700;
          letter-spacing: 1.4px;
        }

        .lr-format-minimal .lr-charge-header {
          letter-spacing: 0.4px;
        }

        .lr-format-minimal .lr-registration,
        .lr-format-minimal .lr-registration * {
          color: #475569;
        }

        .lr-format-minimal .lr-route-title {
          color: #64748b;
          letter-spacing: 1.2px;
        }

        .lr-format-minimal .lr-label {
          color: #94a3b8;
        }

        .lr-format-minimal .lr-party-name,
        .lr-format-minimal .lr-route-value,
        .lr-format-minimal .lr-charge-row > *:last-child,
        .lr-format-minimal .lr-subtotal strong {
          color: #0f172a;
        }

        .lr-format-minimal .lr-cns-number {
          color: #0f172a;
        }

        .lr-format-minimal .lr-copy-name {
          color: #475569;
        }

        .lr-format-minimal .lr-segment-options .active {
          padding: 0 6px;
          border-radius: 4px;
          background: #e2e8f0;
          color: #0f172a;
          text-decoration: none;
        }

        .lr-format-minimal .lr-subtotal {
          background: #f8fafc;
        }

        .lr-format-minimal .lr-grand-total {
          background: #0f172a;
          color: #fff;
        }

        /* ---------------------------------------------------------------- */
        /* STRUCTURED — reference-inspired, independent bilty template      */
        /* ---------------------------------------------------------------- */

        .lr-page.lr-format-structured {
          color: #202b38;
          font-family: Arial, Helvetica, sans-serif;
          font-size: 10.5px;
          letter-spacing: 0;
        }

        .lr-format-structured .structured-content {
          gap: 6px;
          padding: 7px;
          border: 1.5px solid #8794a2;
        }

        .structured-header {
          display: grid;
          grid-template-columns: 13% minmax(0, 1fr) 25%;
          align-items: center;
          gap: 8px;
          min-height: 70px;
          padding: 2px 5px 6px;
          border-bottom: 1px solid #9aa5b1;
        }

        .structured-logo {
          display: flex;
          width: 100%;
          height: 64px;
          align-items: center;
          justify-content: center;
          overflow: hidden;
        }

        .structured-logo img {
          max-width: 100%;
          max-height: 100%;
          object-fit: contain;
        }

        .structured-logo span {
          color: #17324d;
          font-size: 18px;
          font-weight: 800;
        }

        .structured-company {
          min-width: 0;
          text-align: center;
        }

        .structured-company h1 {
          margin: 0;
          color: #17283b;
          font-size: 19px;
          font-weight: 800;
          line-height: 1.1;
        }

        .structured-company p {
          margin: 2px 0 0;
          font-size: 9px;
          line-height: 1.2;
        }

        .structured-company .structured-tagline {
          color: #087e75;
          font-size: 8px;
          font-weight: 700;
        }

        .structured-company .structured-jurisdiction {
          color: #64748b;
          font-size: 8px;
          font-style: italic;
        }

        .structured-identifiers {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 1px 9px;
          margin-top: 3px;
          color: #24384c;
          font-size: 8px;
          line-height: 1.15;
        }

        .structured-contact {
          display: flex;
          min-width: 0;
          flex-direction: column;
          align-items: flex-end;
          gap: 3px;
          overflow-wrap: anywhere;
          font-size: 9px;
          font-weight: 600;
          text-align: right;
        }

        .structured-meta {
          display: grid;
          grid-template-columns: repeat(8, minmax(0, 1fr));
          border-top: 1px solid #9aa5b1;
          border-left: 1px solid #c6cdd4;
        }

        .structured-meta-cell {
          display: flex;
          min-width: 0;
          min-height: 35px;
          flex-direction: column;
          justify-content: center;
          gap: 2px;
          padding: 4px 6px;
          border-right: 1px solid #c6cdd4;
          border-bottom: 1px solid #c6cdd4;
          overflow-wrap: anywhere;
        }

        .structured-meta-cell span,
        .structured-detail span,
        .structured-amount-words span {
          color: #5d6874;
          font-size: 8px;
          font-weight: 700;
          text-transform: uppercase;
        }

        .structured-meta-cell strong {
          color: #17283b;
          font-size: 10px;
          font-weight: 700;
        }

        .structured-meta-cell.is-prominent strong {
          color: #087e75;
          font-size: 13px;
        }

        .structured-parties {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) minmax(150px, 0.82fr);
          gap: 6px;
        }

        .structured-panel {
          min-width: 0;
          border: 1px solid #aeb8c2;
        }

        .structured-panel h2,
        .structured-charges h2,
        .structured-footer-panel h2 {
          margin: 0;
          padding: 4px 7px;
          border-bottom: 1px solid #aeb8c2;
          background: #edf1f4;
          color: #17324d;
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 0.4px;
          text-transform: uppercase;
        }

        .structured-panel-body {
          display: flex;
          min-height: 76px;
          flex-direction: column;
          gap: 2px;
          padding: 5px 7px;
          overflow-wrap: anywhere;
          font-size: 9px;
        }

        .structured-party-name,
        .structured-panel-body > strong {
          color: #17283b;
          font-size: 11px;
        }

        .structured-insurance .structured-panel-body.is-uninsured {
          align-items: center;
          justify-content: center;
          text-align: center;
        }

        .structured-insurance .structured-panel-body.is-uninsured strong {
          font-size: 10px;
        }

        .structured-main {
          display: grid;
          grid-template-columns: minmax(0, 1.9fr) minmax(0, 0.9fr);
          flex: 1;
          min-height: 0;
          border: 1px solid #aeb8c2;
        }

        .structured-shipment {
          display: flex;
          min-width: 0;
          flex-direction: column;
        }

        .structured-shipment-table {
          width: 100%;
          flex: 1;
          border-collapse: collapse;
          table-layout: fixed;
        }

        .structured-shipment-table th,
        .structured-shipment-table td {
          padding: 4px 5px;
          border-right: 1px solid #aeb8c2;
          border-bottom: 1px solid #aeb8c2;
          overflow-wrap: anywhere;
          text-align: center;
          vertical-align: top;
        }

        .structured-shipment-table th {
          background: #edf1f4;
          color: #17324d;
          font-size: 8px;
          font-weight: 800;
        }

        .structured-shipment-table th:nth-child(1) { width: 7%; }
        .structured-shipment-table th:nth-child(2) { width: 33%; }
        .structured-shipment-table th:nth-child(3) { width: 15%; }
        .structured-shipment-table th:nth-child(4) { width: 12%; }
        .structured-shipment-table th:nth-child(5),
        .structured-shipment-table th:nth-child(6) { width: 16.5%; }

        .structured-shipment-table td:nth-child(2) {
          color: #17283b;
          font-weight: 700;
          text-align: left;
        }

        .structured-item-row {
          height: 1.45in;
        }

        .structured-shipment-details {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          border-top: 1px solid #aeb8c2;
        }

        .structured-detail {
          display: flex;
          min-width: 0;
          min-height: 30px;
          flex-direction: column;
          justify-content: center;
          gap: 2px;
          padding: 4px 6px;
          border-right: 1px solid #d2d8de;
          border-bottom: 1px solid #d2d8de;
          overflow-wrap: anywhere;
          font-size: 9px;
        }

        .structured-detail strong {
          color: #24384c;
          font-size: 9px;
        }

        .structured-charges {
          display: flex;
          min-width: 0;
          flex-direction: column;
          border-left: 1px solid #aeb8c2;
        }

        .structured-charges h2 {
          border-color: #17324d;
          background: #17324d;
          color: #fff;
        }

        .structured-charge-table {
          flex: 1;
        }

        .structured-charge-row {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          gap: 5px;
          padding: 4px 6px;
          border-bottom: 1px solid #d2d8de;
          font-size: 9px;
        }

        .structured-charge-row strong {
          color: #24384c;
          text-align: right;
        }

        .structured-charge-row.is-subtotal {
          background: #f4f6f8;
          font-weight: 700;
        }

        .structured-grand-total {
          display: flex;
          justify-content: space-between;
          gap: 5px;
          padding: 7px 8px;
          background: #17324d;
          color: #fff;
          font-size: 11px;
        }

        .structured-amount-words {
          display: flex;
          flex-direction: column;
          gap: 4px;
          padding: 6px;
          border-bottom: 1px solid #d2d8de;
        }

        .structured-amount-words strong {
          color: #24384c;
          font-size: 9px;
          line-height: 1.3;
        }

        .structured-to-bill {
          display: flex;
          flex: 1;
          align-items: center;
          justify-content: center;
          padding: 12px;
          color: #17324d;
          font-size: 14px;
          font-weight: 700;
          text-align: center;
        }

        .structured-basis {
          padding: 5px 6px;
          border-top: 1px solid #aeb8c2;
        }

        .structured-basis h2 {
          margin: 0 0 4px;
          color: #17324d;
          font-size: 8px;
          font-weight: 800;
          text-transform: uppercase;
        }

        .structured-basis-options {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 3px 5px;
          font-size: 8px;
          overflow-wrap: anywhere;
        }

        .structured-gst-payable {
          margin-top: 5px;
          padding-top: 4px;
          border-top: 1px solid #d2d8de;
        }

        .structured-gst-payable > strong {
          color: #5d6874;
          font-size: 8px;
          text-transform: uppercase;
        }

        .structured-gst-payable-options {
          display: flex;
          flex-wrap: wrap;
          gap: 3px 6px;
          margin-top: 3px;
          font-size: 8px;
          overflow-wrap: anywhere;
        }

        .structured-acknowledgement {
          display: grid;
          grid-template-columns: 1.1fr 0.7fr 1.15fr 1.1fr 1fr;
          align-items: center;
          gap: 5px;
          min-height: 28px;
          padding: 4px 6px;
          border: 1px solid #aeb8c2;
          color: #24384c;
          font-size: 8px;
          overflow-wrap: anywhere;
        }

        .structured-acknowledgement strong {
          color: #17324d;
          text-transform: uppercase;
        }

        .structured-footer {
          display: grid;
          grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr) minmax(0, 0.85fr);
          min-height: 68px;
          border: 1px solid #aeb8c2;
        }

        .structured-footer-panel {
          display: flex;
          min-width: 0;
          flex-direction: column;
          gap: 2px;
          padding: 4px 7px;
          border-right: 1px solid #c6cdd4;
          overflow-wrap: anywhere;
          font-size: 9px;
        }

        .structured-footer-panel h2 {
          margin: 0 0 2px;
          padding: 0;
          border: 0;
          background: transparent;
        }

        .structured-footer-panel p {
          margin: 0;
        }

        .structured-bank-qr {
          width: 34px;
          height: 34px;
          object-fit: contain;
        }

        .structured-signature {
          align-items: center;
          justify-content: flex-end;
          border-right: 0;
          text-align: center;
        }

        .structured-signature img {
          max-width: 120px;
          max-height: 30px;
          object-fit: contain;
        }

        .structured-signature strong {
          color: #17324d;
        }

        .structured-staff-signature {
          margin-top: 3px;
        }

        .structured-copy-name {
          color: #087e75;
          font-size: 8px;
          font-weight: 800;
        }

        .structured-terms {
          padding: 3px 5px 0;
          border-top: 1px solid #d2d8de;
          color: #52606d;
          font-size: 8px;
          line-height: 1.25;
        }

        /* ============================================================= */
        /* HEADER                                                         */
        /* ============================================================= */

        .lr-header {
          display: grid;
          grid-template-columns: 38% 37% 25%;
          border-bottom: 1px solid #111;
        }

        .lr-company-section {
          padding: 5px 6px;
          border-right: 1px solid #111;
        }

        .lr-company-top {
          display: flex;
          gap: 7px;
          margin-bottom: 4px;
        }

        .lr-logo {
          width: 70px;
          height: 110px;
          min-width: 60px;
          overflow: hidden;
          background: #fff;
        }

        .lr-logo img {
          width: 100%;
          height: 100%;
        }

        .lr-company-name {
          color: #EF6711;
          font-size: 19px;
          font-weight: 900;
          line-height: 1.15;
          margin-bottom: 4px;
          text-transform: uppercase;
          letter-spacing: 0.3px;
        }

        .lr-jurisdiction {
          flex: none;
          margin-bottom: 2px;
          color: #64748b;
          font-size: 10px;
          font-style: italic;
          text-align: center;
        }

        .lr-company-details {
          font-size: 12px;
          line-height: 1.4;
          color: #3f3f46;
        }

        .lr-company-address {
          margin-bottom: 2px;
        }

        .lr-company-contact {
          margin-bottom: 4px;
          color: #16213e;
          font-weight: 600;
        }

        .lr-registration {
          color: #EF6711;
          font-weight: 700;
          line-height: 1.4;
          font-size: 10.5px;
          margin-bottom: 4px;
          letter-spacing: 0.2px;
        }

        .lr-bank-details {
          font-size: 10.5px;
          line-height: 1.4;
          border-top: 1.5px solid #16213e;
          padding-top: 3px;
          letter-spacing: 0.2px;
          font-weight: 600;
          color: #26314a;
        }

        .lr-bank-title {
          font-weight: 900;
          letter-spacing: 0.5px;
          color: #16213e;
          margin-bottom: 1px;
          font-size: 10.5px;
        }

        /* ============================================================= */
        /* ROUTE                                                          */
        /* ============================================================= */

        .lr-route-section {
          border-right: 1px solid #111;
          font-weight: 600;
          font-size: 13px;
        }

        .lr-route-row {
          height: 30px;
          display: grid;
          grid-template-columns: 52px 1fr;
          border-bottom: 1px solid #111;
          font-weight: 600;
          font-size: 13px;
        }

        .lr-route-title {
          display: flex;
          align-items: center;
          justify-content: center;
          border-right: 1px solid #111;
          font-weight: 700;
          font-size: 12.5px;
          letter-spacing: 0.4px;
          color: #000;
        }

        .lr-route-value {
          display: flex;
          align-items: center;
          padding: 0 8px;
          font-size: 17px;
          font-weight: 700;
          color: #16213e;
        }

        .lr-delivery-office {
          padding: 4px 8px;
        }

        .lr-handwriting {
          margin-top: 4px;
          margin-bottom: 3px;
          font-size: 16px;
          font-weight: 600;
          color: #1a1a2e;
        }

        .lr-mini-row {
          display: flex;
          gap: 5px;
          margin-top: 2px;
          font-size: 11.5px;
          color: #3f3f46;
        }

        .lr-mini-row span:first-child {
          font-weight: 700;
          color: #16213e;
        }

        /* ============================================================= */
        /* SEGMENTS                                                       */
        /* ============================================================= */

        .lr-segment-section {
          font-size: 11px;
          color: #26314a;
        }

        .lr-segment-title {
          text-align: center;
          font-weight: 900;
          padding: 4px;
          border-bottom: 1px solid #111;
          background: #16213e;
          color: #fff;
          letter-spacing: 0.7px;
          font-size: 11.5px;
        }

        .lr-segment-options {
          display: flex;
          justify-content: space-around;
          padding: 4px 2px;
          border-bottom: 1px solid #111;
          font-weight: 600;
          color: #6b7280;
        }

        .lr-segment-options .active {
          font-weight: 900;
          text-decoration: underline;
          color: #b91c1c;
        }

        .lr-segment-info {
          padding: 3px 6px;
          border-bottom: 1px solid #111;
        }

        .lr-segment-info b {
          color: #16213e;
        }

        /* ============================================================= */
        /* MAIN CONTENT                                                   */
        /* ============================================================= */

        .lr-content {
          flex: 1;
          display: grid;
          grid-template-columns: 75% 25%;
          border-bottom: 1px solid #111;
          min-height: 0;
        }

        .lr-main {
          border-right: 1px solid #111;
          display: flex;
          flex-direction: column;
          min-height: 0;
        }

        /* ============================================================= */
        /* PARTIES                                                        */
        /* ============================================================= */

        .lr-parties {
          min-height: 1.95in;
          display: grid;
          grid-template-columns: 1fr 1fr;
        }

        .lr-party {
          border-bottom: 1px solid #111;
          border-right: 1px solid #111;
        }

        .lr-party:last-child {
          border-right: 0;
        }

        .lr-vertical-title {
          width: 24px;
          min-width: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          writing-mode: vertical-rl;
          transform: rotate(180deg);
          font-size: 10px;
          font-weight: 900;
          border-right: 1px solid #111;
          letter-spacing: 1px;
          background-color: #16213e;
          color: white;
        }

        .lr-party-content {
          padding: 2px 6px;
          flex: 1;
          min-width: 0;
        }

        .lr-label {
          display: block;
          font-size: 9.5px;
          color: #6b7280;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.4px;
          margin-bottom: 2px;
        }

        .lr-party-name {
          font-size: 17px;
          font-weight: 800;
          color: #16213e;
          margin-bottom: 3px;
        }

        .lr-party-address {
          font-size: 15px;
          line-height: 1.35;
          color: #3f3f46;
          margin-bottom: 2px;
        }

        .lr-party-detail {
          font-size: 12px;
          margin-top: 3px;
          color: #26314a;
          font-weight: 600;
        }

        /* ============================================================= */
        /* SHIPMENT                                                       */
        /* ============================================================= */

        .lr-shipment {
          display: flex;
          flex-direction: column;
          flex: 1;
          min-height: 0;
        }

        .lr-shipment-body {
          display: flex;
          flex: 1;
          min-height: 0;
        }

        .lr-shipment-left {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          border-right: 1px solid #111;
        }

        .lr-shipment-right {
          width: 50%;
          min-width: 30%;
          display: flex;
          flex-direction: column;
        }

        .lr-shipment-row {
          display: grid;
          border-bottom: 1px solid #111;
        }

        .lr-shipment-row > * {
          border-right: 1px solid #111;
          padding: 3px 5px;
        }

        .lr-shipment-row > *:last-child {
          border-right: 0;
        }

        .row-two {
          grid-template-columns: 30% 40% 30%;
          min-height: 34px;
        }

        .row-three {
          grid-template-columns: 55% 45%;
          min-height: 34px;
        }

        .lr-field {
          display: flex;
          flex-direction: column;
          justify-content: center;
        }

        .lr-field-value {
          font-size: 13.5px;
          font-weight: 600;
          color: #16213e;
          word-break: break-word;
        }

        /* Row 1 (left column): Pkgs / Packing / Private Mark */
        .lr-row-one {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          border-bottom: 1px solid #111;
          min-height: 42px;
        }

        .lr-row-one-cell {
          border-right: 1px solid #111;
          padding: 3px 5px;
          display: flex;
          align-items: center;
        }

        .lr-row-one-cell:last-child {
          border-right: 0;
        }

        /* ============================================================= */
        /* CNS NO. / CNS DATE / VEHICLE NO.                               */
        /* ============================================================= */

        .lr-cns-vehicle-top {
          min-height: 100px;
          display: flex;
          align-items: stretch;
          border-bottom: 1px solid #111;
        }

        .lr-cns-cell {
          flex: 1;
          border-right: 1px solid #111;
          display: flex;
          flex-direction: column;
        }

        .lr-vehicle-cell {
          flex: 1;
          display: flex;
          align-items: stretch;
        }

        .lr-cns-label {
          width: 20px;
          min-width: 20px;
          font-size: 9px;
        }

        .lr-cns-top {
          flex: 1;
          min-height: 54px;
          display: flex;
          align-items: stretch;
          border-bottom: 1px solid #111;
        }

        .lr-cns-number {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #EF6711;
          font-size: 20px;
          font-weight: 900;
          letter-spacing: 0.4px;
        }

        .lr-vehicle-number {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 15px;
          font-weight: 800;
          color: #16213e;
          letter-spacing: 0.4px;
        }

        .lr-cns-date-row {
          min-height: 28px;
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 3px 8px;
        }

        .lr-cns-date-row .lr-label {
          margin-bottom: 0;
        }

        .lr-cns-date-row strong {
          font-size: 13px;
          color: #16213e;
          font-weight: 800;
        }

        /* Aligns with row-three on the left */
        .lr-actual-charged-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          min-height: 34px;
          border-bottom: 1px solid #111;
        }

        .lr-actual-charged-row > * {
          padding: 3px 5px;
          border-right: 1px solid #111;
        }

        .lr-actual-charged-row > *:last-child {
          border-right: 0;
        }

        /* ============================================================= */
        /* BOTTOM ROW: TERMS / DESCRIPTION / CLASSIFICATION / ACK         */
        /* ============================================================= */

        .lr-bottom-row-left {
          display: flex;
          flex: 1;
          min-height: 92px;
        }

        .lr-terms-cell {
          width: 58%;
          padding: 4px;
          border-right: 1px solid #111;
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .lr-terms-text {
          font-size: 11px;
          font-weight: 300;
          line-height: 1.1;
          letter-spacing: 0.4px;
          text-align: start;
          color: #3f3f46;
        }

        .lr-terms-caption {
          font-size: 12px;
          font-weight: 400;
          color: #16213e;
        }

        .lr-description-cell {
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .lr-description-inner {
          flex: 1;
          display: flex;
          flex-direction: column;
          padding: 4px 6px;
        }

        .lr-goods-block {
          padding-top: 5px;
          border-top: 1px dashed #a1a1aa;
        }

        .lr-classification-block {
          padding-bottom: 5px;
        }

        .lr-copy-name-row {
          border-top: 1px solid #111;
          padding: 3px 6px;
        }

        .lr-goods-value {
          margin-top: 5px;
          font-size: 13px;
          font-weight: 700;
          color: #16213e;
          line-height: 1.3;
          word-break: break-word;
        }

        .lr-goods-block .lr-goods-value {
          font-size: 16px;
        }

        .lr-classification-block .lr-goods-value {
          margin-top: 3px;
          font-size: 11px;
          font-weight: 600;
          color: #52525b;
        }

        .lr-ack-cell {
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .lr-insurance-row {
          display: grid;
          grid-template-columns: 58% 42%;
          border-bottom: 1px solid #111;
        }

        .lr-insurance-row > * {
          padding: 3px 5px;
          border-right: 1px solid #111;
        }

        .lr-insurance-row > *:last-child {
          border-right: 0;
        }

        .lr-ack-banner {
          text-align: center;
          padding: 4px 4px;
          font-size: 11.5px;
          font-weight: 900;
          color: #fff;
          background: #16213e;
          letter-spacing: 0.5px;
        }

        .lr-ack-footer {
          flex: 1;
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          padding: 5px 7px;
          gap: 8px;
        }

        .lr-copy-name {
          text-align: center;
          color: #EF6711;
          font-size: 15px;
          font-weight: 900;
          letter-spacing: 0.4px;
        }

        .lr-copy-date,
        .lr-copy-sign {
          font-size: 12px;
          color: #52525b;
          font-weight: 600;
        }

        /* ============================================================= */
        /* CHARGES (RIGHT COLUMN)                                         */
        /* ============================================================= */

        .lr-charges {
          font-size: 12.5px;
          display: flex;
          flex-direction: column;
          color: #26314a;
        }

        .lr-charge-header {
          min-height: 22px;
          display: grid;
          grid-template-columns: 60% 40%;
          font-weight: 800;
          border-bottom: 1px solid #111;
          background: #16213e;
          color: #fff;
          letter-spacing: 0.3px;
        }

        .lr-charge-header span {
          display: flex;
          align-items: center;
          padding: 3px 6px;
          border-right: 1px solid rgba(255, 255, 255, 0.25);
        }

        .lr-charge-header span:last-child {
          border-right: 0;
          justify-content: flex-end;
        }

        .lr-charge-row {
          min-height: 19px;
          display: grid;
          grid-template-columns: 60% 40%;
          border-bottom: 1px solid #111;
        }

        .lr-charge-row > * {
          padding: 2.5px 6px;
          border-right: 1px solid #111;
          font-weight: 600;
        }

        .lr-charge-row > *:last-child {
          border-right: 0;
          text-align: right;
          font-weight: 700;
          color: #16213e;
        }

        .lr-subtotal {
          font-weight: 800;
          background: #f4f5f7;
        }

        .lr-subtotal strong {
          color: #16213e;
        }

        .lr-grand-total {
          min-height: 30px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 5px 8px;
          border-bottom: 1px solid #111;
          font-size: 14px;
          color: #fff;
          background: #EF6711;
          letter-spacing: 0.3px;
        }

        .lr-amount-words {
          min-height: 50px;
          padding: 5px 6px;
          border-bottom: 1px solid #111;
        }

        .lr-amount-words > div:last-child {
          margin-top: 4px;
          font-size: 12px;
          line-height: 1.35;
          font-weight: 700;
          color: #16213e;
        }

        /* ============================================================= */
        /* PAYMENT                                                        */
        /* ============================================================= */

        .lr-basis {
          min-height: 46px;
          padding: 5px 6px;
          border-bottom: 1px solid #111;
        }

        .lr-checkbox-row {
          display: flex;
          justify-content: space-between;
          gap: 4px;
          margin-top: 4px;
          font-size: 11px;
          font-weight: 600;
          color: #26314a;
        }

        .lr-cod-row {
          min-height: 24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 4px;
          border-bottom: 1px solid #111;
          font-weight: 700;
        }

        .lr-gst-payable {
          min-height: 38px;
          padding: 5px 6px;
          border-bottom: 1px solid #111;
        }

        .lr-authorized {
          flex: 1;
          padding: 5px 6px;
          text-align: start;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
        }

        .lr-authorized-space {
          flex: 1;
          min-height: 16px;
          margin-right: 50px;
          margin-top: 10px;
        }

        .lr-authorized strong {
          display: block;
          font-size: 10.5px;
          color: #16213e;
        }

        .lr-authorized-line {
          width: 80%;
          margin: 12px auto 3px;
          border-top: 1px solid #111;
        }

        .lr-authorized span {
          font-size: 10.5px;
          color: #6b7280;
        }

        /* ============================================================= */
        /* FOOTER                                                         */
        /* ============================================================= */

        .lr-footer {
          padding: 4px 8px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 15px;
          font-size: 10px;
          background: #f7f7f8;
          border-top: 1px solid #111;
        }

        .lr-footer-text {
          max-width: 85%;
          color: #52525b;
          font-weight: 500;
        }

        .lr-footer strong {
          color: #b91c1c;
          white-space: nowrap;
          letter-spacing: 0.3px;
          font-size: 11px;
        }

        /* ============================================================= */
        /* SCREEN RESPONSIVE                                              */
        /* ============================================================= */


        /* ============================================================= */
        /* PRINT                                                          */
        /* A4 landscape with a 5mm margin on every side. The printable    */
        /* area is 287mm x 200mm, which .lr-page is sized to fill         */
        /* exactly — no larger, so nothing is cut off by the printer.     */
        /* ============================================================= */

        @media print {
            @page {
              size: A4 landscape;
              margin: 5mm;
            }

            @page lr-pair {
              size: A4 portrait;
              margin: 0;
            }

            @page lr-copy {
              size: A4 landscape;
              margin: 5mm;
            }

            html,
            body {
              margin: 0 !important;
              padding: 0 !important;
              width: 100%;
              background: white !important;
            }

            .lr-preview {
              min-height: 0 !important;
              background: white !important;
            }

            .lr-toolbar {
              display: none !important;
            }

            .lr-document {
              display: block !important;
              padding: 0 !important;
              gap: 0 !important;
            }

            .lr-copy-pair + .transport-terms-page {
              page-break-before: always;
              break-before: page;
              page: lr-pair;
              width: 210mm !important;
              height: 297mm !important;
              max-width: 210mm !important;
              min-height: 0 !important;
              margin: 0 !important;
              padding: 5mm !important;
              overflow: hidden;
            }

            /* .lr-page is already a fixed 287mm x 200mm — that alone fills exactly
              one printable page with no gap and no overflow, so there's no longer
              any need for a wrapping frame, vh sizing, or flex centering. Those
              were the actual source of the blank-page bug: vh is computed
              inconsistently across browsers/OSes in print contexts and can end up
              a fraction over one page, spilling an almost-empty page 2. */
            .lr-page {
              page: lr-copy;
              width: 287mm;
              height: 200mm;
              margin: 0 !important;
              box-shadow: none !important;
            }

            .lr-page-content {
              border: 1px solid #111;
            }

            /* Break before every copy that has a preceding sibling — i.e. every
              page except the first. With only one copy selected, there is no
              earlier sibling, so this selector simply never matches — a
              single-copy print can never produce an extra page, guaranteed
              (unlike page-break-after + :last-child, which Chrome sometimes still
              fires even when :last-child should cancel it). */
            .lr-page + .lr-page {
              page-break-before: always;
              break-before: page;
            }

            * {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
          }
`;

export function LRStyles() {
  return <style dangerouslySetInnerHTML={{ __html: LR_CSS }} />;
}
