import type { Metadata } from "next";
import { notFound } from "next/navigation";

import dbConnect from "@/lib/db";
import ConsignmentModel from "@/models/Consignment";
import { loadCompanySettings } from "@/lib/company-settings-server";
import { LR_COPY_LABELS, parseCopies } from "@/lib/lr-copies";
import { LorryCopySet, LRStyles } from "@/components/billing/Printpreview";
import { PrintToolbar } from "@/components/print/PrintToolbar";
import { TransportTermsPage } from "@/components/print/TransportTermsPage";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ copies?: string | string[]; toolbar?: string | string[] }>;
};

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { token } = await params;
  if (!UUID_V4.test(token)) return { title: "LR", robots: { index: false, follow: false } };

  await dbConnect();
  const lr = await ConsignmentModel.findOne({ publicPdfToken: token })
    .select("consignmentNumber")
    .lean();
  return {
    title: lr?.consignmentNumber ? `LR-${lr.consignmentNumber}` : "LR",
    robots: { index: false, follow: false },
  };
}

/** Public print sheet for the same unlisted bearer token as /b/:token. */
export default async function PublicLrSheetPage({ params, searchParams }: Props) {
  const { token } = await params;
  if (!UUID_V4.test(token)) notFound();

  const query = await searchParams;
  const parsed = parseCopies(first(query.copies));
  if (!parsed.ok) notFound();

  await dbConnect();
  const record = await ConsignmentModel.findOne({ publicPdfToken: token }).lean();
  if (!record?.companyId) notFound();

  const settings = await loadCompanySettings(record.companyId);
  const values = JSON.parse(JSON.stringify(record));
  const copies: (string | undefined)[] = parsed.copies.length
    ? parsed.copies.map((key) => LR_COPY_LABELS[key])
    : [undefined];

  return (
    <div className="lr-preview">
      <LRStyles />
      {first(query.toolbar) === "1" && (
        <PrintToolbar title={`LR ${values.consignmentNumber ?? ""}`.trim()} />
      )}
      <div className="lr-document">
        <LorryCopySet
          copies={copies}
          values={values}
          company={settings}
          lrFormat={settings.lrFormat}
          pairTwoCopies={settings.biltyPrintLayout === "paired-portrait"}
        />
      </div>
      <TransportTermsPage
        companyCity={settings.city}
        orientation={
          copies.length === 2 && settings.biltyPrintLayout === "paired-portrait"
            ? "portrait"
            : "landscape"
        }
      />
    </div>
  );
}
