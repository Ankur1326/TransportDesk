import type { LRFormat } from "@/lib/company-settings";

export interface LRFormatMeta {
  name: string;
  tagline: string;
  description: string;
  /** Short "good for" notes shown on the format card. */
  tags: string[];
  /** Brand colours used for the swatches on the card. */
  swatch: [string, string];
}

export const LR_FORMAT_META: Record<LRFormat, LRFormatMeta> = {
  classic: {
    name: "Classic",
    tagline: "The traditional ruled bilty",
    description: "Balanced three-column header with company, route and segment, navy title bars and an orange highlight. Familiar to drivers, godowns and clerks.",
    tags: ["Everyday use", "Familiar"],
    swatch: ["#16213e", "#ef6711"],
  },
  executive: {
    name: "Executive",
    tagline: "Premium navy and gold",
    description: "A deep navy company band with a gold rule, gold highlights and a gold grand-total bar. Makes the bilty look like a quality document.",
    tags: ["Premium", "Corporate"],
    swatch: ["#0b1f3a", "#b8893b"],
  },
  minimal: {
    name: "Minimal",
    tagline: "Quiet, hairline, ink-saving",
    description: "Light grey headings, hairline borders and generous contrast on the numbers that matter. Prints cleanly and uses far less ink.",
    tags: ["Saves ink", "Light"],
    swatch: ["#0f172a", "#e2e8f0"],
  },
  structured: {
    name: "Structured",
    tagline: "A reference-inspired freight bilty",
    description: "A distinct carrier header, bilty and route details, consignor and consignee panels, a shipment table, and separate freight and bank sections.",
    tags: ["Ruled layout", "Clear sections"],
    swatch: ["#17324d", "#d8e8e4"],
  },
};
