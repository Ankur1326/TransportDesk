import type { Icon } from "@/components/icons";
import {
  Building2,
  FileCheck2,
  FileText,
  Languages,
  Lock,
  PackageSearch,
  Receipt,
  Truck,
  UserRound,
  Wallet,
  Warehouse,
} from "@/components/icons";

/**
 * PUBLIC-SITE CONTENT: single source of truth for Home, /features, /about,
 * /contact and the auth side panel.
 *
 * Rules for editing this file
 * ---------------------------
 * 1. Every claim must map to something the dashboard does today. The evidence
 *    for each block is noted in the comments ("Verified:") so it can be re-checked.
 * 2. No invented numbers: no customer counts, uptime, awards, prices or testimonials.
 *    Figures in `facts` are counted from the code and must be updated if the code changes.
 * 3. Plain words. Avoid: seamless, powerful, revolutionize, all-in-one, next-gen,
 *    empower, effortless, cutting-edge.
 * 4. `sample` data is illustrative and is never saved. Label it as a sample wherever it is shown.
 *
 * Exports kept from the old file so existing pages keep compiling:
 * `features`, `steps`, `highlights`, `faqs`.
 */

/* -------------------------------------------------------------------------- */
/* Site map (purpose and primary action per public page)                      */
/* -------------------------------------------------------------------------- */

export const siteMap = [
  { href: "/", page: "Home", goal: "Make a transport-office owner understand the product in 10 seconds and start an account.", primaryCta: "Create your account" },
  { href: "/features", page: "Features", goal: "Let a doubtful owner check each daily job (LR, bill, ledger, hire) before signing up.", primaryCta: "Create your account" },
  { href: "/about", page: "About", goal: "Say who the product is for and what it will and won't do. No invented history.", primaryCta: "Create your account" },
  { href: "/contact", page: "Contact", goal: "Give a clear way to ask a question. Shows only channels that are configured.", primaryCta: "Message us" },
  { href: "/sign-up", page: "Sign up", goal: "Self-serve account creation. Accounts can sign in immediately.", primaryCta: "Create account" },
  { href: "/sign-in", page: "Sign in", goal: "Return users go straight to the dashboard.", primaryCta: "Sign in" },
] as const;

/* -------------------------------------------------------------------------- */
/* Home page                                                                  */
/* -------------------------------------------------------------------------- */

export const home = {
  hero: {
    eyebrow: "For transport offices and fleet owners in India",
    headline: "Write the bilty. Track the truck. Collect the money.",
    subhead:
      "TransportDesk is where your office issues lorry receipts, follows each consignment to delivery, raises GST freight bills and keeps party and supplier ledgers, in LR formats your drivers and godowns already recognise.",
    primaryCta: "Create your account",
    secondaryCta: "See how it works",
    /** Short, factual lines under the buttons. Verified: sign-up route sets isApproved true. */
    reassurance: ["Runs in the browser, nothing to install", "New accounts can sign in straight away"],
  },

  problemsHeading: "The jobs that eat your week",
  problemsIntro: "Most transport offices know these by heart.",

  copiesHeading: "One LR, four copies, ready to print",
  copiesBody:
    "Every consignment has a Lorry, Consignee, Consignor and File copy. Download each one as a PDF, or all four in a single file, laid out in the format you pick.",

  workflowHeading: "From booking to payment, in the order you do it",

  formatsHeading: "Seven LR layouts. Pick the one your office likes.",
  formatsBody:
    "Preview each layout with a sample consignment in Settings and switch whenever you want. One is built to stay readable on carbon copies, another to save ink.",

  factsHeading: "What's in the box",

  hindiHeading: "Hindi next to the English",
  hindiBody:
    "The LR form can show a Hindi meaning in brackets beside each label, such as charge names like भाड़ा (freight) and उतराई शुल्क (unloading charges), so new staff know what to fill in.",

  closing: {
    headline: "Issue your first LR today.",
    body: "Create an account, add your company details once, and your name, logo and GST number appear on every document.",
    primaryCta: "Create your account",
    secondaryCta: "Sign in",
  },
} as const;

/** Four ordinary moments, each answered by one feature. Verified against the pages named. */
export const problems = [
  {
    id: "where-is-my-goods",
    moment: "A party calls to ask where their goods are.",
    answer:
      "Every LR carries a status: Booked, On Route, Delivered or Cancelled. Search by LR number, party or route and the answer is on screen. Delivered goods can carry the proof-of-delivery upload.",
    // Verified: lib/consignment-status.ts, bookings page, api consignments/[id]/pod
    feature: "bookings",
  },
  {
    id: "month-end-rekeying",
    moment: "Month-end, and you are typing the same LRs into a bill again.",
    answer:
      "Pick the consignments that are ready to bill and the freight bill fills its own lines, with your GST number, bank details and UPI QR printed on it.",
    // Verified: billing/ready-to-bill page, Billitemstable, bill header
    feature: "freight-bills",
  },
  {
    id: "who-owes-us",
    moment: "Who still owes us money, and for how long?",
    answer:
      "Each party has a ledger with a statement you can download as a PDF. Open invoices are grouped by age (0–30, 31–60, 61–90 and over 90 days), and a received amount is applied to the oldest invoice first.",
    // Verified: components/ledger/LedgerAgeing, api payment/allocate, ledger statement-pdf
    feature: "ledgers",
  },
  {
    id: "is-this-trip-profitable",
    moment: "You hired a market truck. Did the trip make money?",
    answer:
      "Record the hire contract against the LR. The trip-profit report puts LR freight, hire cost, profit and margin side by side for any date range.",
    // Verified: reports/trip-profit page (columns LR Freight, Hire Cost, Profit, Margin)
    feature: "lorry-hire",
  },
] as const;

/** The four copies of an LR. Verified: lib/lr-copies.ts. `colour` is a design hint for Phase 2. */
export const lrCopies = [
  { key: "lorry", label: "Lorry copy", goesTo: "The driver, on the road", colour: "ink" },
  { key: "consignee", label: "Consignee copy", goesTo: "The party receiving the goods", colour: "ink" },
  { key: "consignor", label: "Consignor copy", goesTo: "The party sending the goods", colour: "ink" },
  { key: "file", label: "File copy", goesTo: "Your office record", colour: "ink" },
] as const;

/** Booking-to-payment story. Each stage names the place in the product where it happens. */
export const workflow = [
  { stage: "Book", text: "Create the LR with consignor, consignee, route, goods, weight and charges in one form.", where: "Create Bilty" },
  { stage: "Print", text: "Choose the layout and download the copies each party needs.", where: "Share" },
  { stage: "Move", text: "Mark the LR On Route. If you hired a market truck, record the hire contract.", where: "Bookings, Lorry hire" },
  { stage: "Deliver", text: "Mark it Delivered and upload the proof of delivery.", where: "Bookings" },
  { stage: "Bill", text: "Select delivered consignments and raise a GST freight bill.", where: "Ready to bill" },
  { stage: "Collect", text: "Record what the party paid. It settles the oldest invoice first.", where: "Payments, Ledger" },
] as const;

/** Facts counted from the code (re-count if the code changes). */
export const facts = [
  { value: "7", label: "LR layouts", note: "Classic, Modern, Compact, Ledger, Executive, Minimal, Bold" }, // lib/lr-formats.ts
  { value: "4", label: "copies of every LR", note: "Lorry, Consignee, Consignor, File" }, // lib/lr-copies.ts
  { value: "4", label: "delivery statuses", note: "Booked, On Route, Delivered, Cancelled" }, // lib/consignment-status.ts
  { value: "4", label: "ageing buckets on party ledgers", note: "0–30, 31–60, 61–90, 90+ days" }, // LedgerAgeing.tsx
  { value: "6", label: "document types per vehicle", note: "Insurance, fitness, permit, PUC, road tax, national permit" }, // lib/fleet-types.ts
] as const;

/** Sample consignment for illustrations. Matches lib/lr-sample.ts. Always label it "Sample". */
export const sample = {
  label: "Sample, not real data",
  lr: {
    number: "1",
    from: "Bikaner",
    to: "Ahmedabad",
    consignor: "Shree Ram Traders",
    consignee: "Mehta & Sons Pvt. Ltd.",
    goods: "Guar gum powder, 120 bags (50 kg)",
    weight: "6,000 kg",
    vehicle: "RJ 07 GB 1234",
    freight: "₹42,000",
    status: "Delivered",
  },
  trip: { lrFreight: "₹42,000", hireCost: "₹36,500", profit: "₹5,500", margin: "13.1%" },
  statuses: [
    { lr: "1", route: "Bikaner → Ahmedabad", status: "Delivered" },
    { lr: "2", route: "Jaipur → Surat", status: "On Route" },
    { lr: "3", route: "Jodhpur → Pune", status: "Booked" },
    { lr: "4", route: "Delhi → Jaipur", status: "Delivered" },
  ],
} as const;

/* -------------------------------------------------------------------------- */
/* Features (home grid + /features)                                           */
/* -------------------------------------------------------------------------- */

export interface Feature {
  id: string;
  icon: Icon;
  title: string;
  summary: string;
  details: string[];
}

export const features: Feature[] = [
  {
    id: "lorry-receipts",
    icon: FileText,
    title: "Lorry receipts (LR / bilty)",
    summary: "Issue a complete LR from one form, numbered automatically.",
    details: [
      "Consignor, consignee, route, goods, weight and charges in a single form",
      "LR numbers continue in sequence from the number you start with",
      "Reopen and edit an LR later without re-entering anything",
    ],
  },
  {
    id: "print-and-share",
    icon: FileCheck2,
    title: "LR layouts and PDF copies",
    summary: "Seven layouts, four copies, one click to download.",
    details: [
      "Preview seven layouts with a sample consignment before you choose one",
      "Download the Lorry, Consignee, Consignor and File copies separately, or all four in one PDF",
      "A high-contrast layout for carbon copies and a light layout that saves ink",
    ],
  },
  {
    id: "bookings",
    icon: PackageSearch,
    title: "Bookings and delivery status",
    summary: "Every LR by status, from Booked to Delivered.",
    details: [
      "Filter by Booked, On Route, Delivered or Cancelled, with a count on each",
      "Search by LR number, party or route, and act on several LRs at once",
      "Upload the proof of delivery against the LR when the goods arrive",
      "Status is updated by your team. There is no GPS tracking.",
    ],
  },
  {
    id: "freight-bills",
    icon: Receipt,
    title: "GST freight bills",
    summary: "Turn delivered consignments into a bill without retyping.",
    details: [
      "A Ready to bill list shows consignments waiting to be invoiced",
      "Line items fill themselves from the LRs you select",
      "Your GST number, bank details and UPI QR print on the bill",
      "Bill numbers are generated for you and previewed before printing",
    ],
  },
  {
    id: "ledgers",
    icon: Wallet,
    title: "Party ledgers and payments",
    summary: "Know who owes you, and for how long.",
    details: [
      "A ledger for every customer with a downloadable PDF statement",
      "Open invoices grouped into 0–30, 31–60, 61–90 and over 90 days",
      "Record one received amount and it clears the oldest invoices first. Any leftover is kept as an advance.",
      "Opening balances for parties you already have a history with",
    ],
  },
  {
    id: "lorry-hire",
    icon: Truck,
    title: "Lorry hire and trip profit",
    summary: "Track market trucks, what you owe, and what each trip earned.",
    details: [
      "Hire contracts with truck, route, cargo, freight and payments",
      "A settlement summary shows gross hire, what has been paid and what is pending",
      "Status from Hired to In Transit to Delivered, with printable and shareable contracts",
      "A trip-profit report compares LR freight with hire cost for any date range",
      "Supplier ledgers and statements for the owners you hire from",
    ],
  },
  {
    id: "fleet",
    icon: Warehouse,
    title: "Vehicles and drivers",
    summary: "Keep your own and market vehicles, with their papers, in one list.",
    details: [
      "Record each vehicle as Own or Market, with its registration number",
      "Store insurance, fitness, permit, PUC, road tax and national permit with number, dates and a file",
      "A drivers list to pick from when you book",
    ],
  },
  {
    id: "parties",
    icon: UserRound,
    title: "Customers and parties",
    summary: "Save a party once. Reuse it everywhere.",
    details: [
      "GSTIN, address and contact details stored once",
      "Pick a saved party while creating an LR or a bill",
      "Add, edit or remove parties at any time",
    ],
  },
  {
    id: "your-brand",
    icon: Building2,
    title: "Your company on every document",
    summary: "Your name, logo, signature and terms, not ours.",
    details: [
      "Company logo, address, GST and contact details print on LRs and bills",
      "Your own terms and conditions for LRs, invoices and quotations",
      "Hindi meanings beside the labels on the LR form",
    ],
  },
  {
    id: "privacy",
    icon: Lock,
    title: "Private to your company",
    summary: "Each company sees only its own records.",
    details: [
      "Sign-in is required for everything inside the dashboard",
      "Consignments, bills and parties are scoped to your account",
      "Passwords are hashed and never stored in plain text",
    ],
  },
];

/** Short three-step version, for places that need less than the full workflow. */
export const steps = [
  {
    title: "Create your account",
    description: "Sign up with your email. New accounts can sign in straight away.",
  },
  {
    title: "Add your company details",
    description: "Enter your name, address, GST number and logo once. They appear on every document.",
  },
  {
    title: "Book, print and bill",
    description: "Create LRs, download the copies, update delivery status and raise freight bills from the same place.",
  },
];

export const highlights = [
  { icon: FileText, label: "Seven LR layouts" },
  { icon: Languages, label: "Hindi labels on the LR form" },
  { icon: FileCheck2, label: "PDF copy for every party" },
  { icon: Receipt, label: "GST freight bills" },
];

/* -------------------------------------------------------------------------- */
/* FAQ                                                                        */
/* -------------------------------------------------------------------------- */

export const faqs = [
  {
    q: "Who is this for?",
    a: "Transport companies, commission agents and fleet owners who issue lorry receipts and freight bills and want them in one place instead of bilty books and spreadsheets.",
  },
  {
    q: "Do I need to install anything?",
    a: "No. It runs in the browser on a phone, tablet or computer. Sign in and start working.",
  },
  {
    q: "Does it track my trucks by GPS?",
    a: "No. Your team sets each LR to Booked, On Route or Delivered, and can upload the proof of delivery. There is no live location.",
  },
  {
    q: "Can I use my own company name and logo?",
    a: "Yes. Add your name, address, GST number, logo, signature and terms in Settings. They are used on every LR and bill you print.",
  },
  {
    q: "Which LR layouts are there?",
    a: "Seven: Classic, Modern, Compact, Ledger, Executive, Minimal and Bold. Preview them with a sample consignment in Settings and change whenever you like.",
  },
  {
    q: "How do I record a payment from a party?",
    a: "Enter the amount received. It is applied to that party's open invoices, oldest first. Anything left over is saved as an advance.",
  },
  {
    q: "Can I manage trucks I hire from the market?",
    a: "Yes. Create a hire contract, record payments to the supplier and see supplier ledgers. The trip-profit report compares what you billed with what the truck cost.",
  },
  {
    q: "Is my data visible to other companies?",
    a: "No. Each company's consignments, bills, parties and ledgers are tied to its own account.",
  },
  {
    q: "How do I get help?",
    a: "Use the details on the Contact page. Support channels appear there once they are set up.",
  },
];

/* -------------------------------------------------------------------------- */
/* About and Contact                                                          */
/* -------------------------------------------------------------------------- */

/** No founder story or company history is invented here. Add one only if you can stand behind it. */
export const aboutCopy = {
  headline: "Software for the transport office, in its own language",
  intro: [
    "A transport office runs on a handful of documents: the LR, the freight bill, the hire contract, the party statement. Copies go missing, numbers are typed twice, and a delivery status can mean a phone call.",
    "TransportDesk keeps those documents in one place. You create the LR, print the copies each party needs, follow the consignment to delivery, bill it, and see who has paid.",
  ],
  principles: [
    { title: "Built around the LR", body: "The lorry receipt is the centre of the product, not a side feature. Everything else, from bills to ledgers, grows out of it." },
    { title: "Your name on every page", body: "Documents carry your company name, logo, GST details and terms. Your customers see your business." },
    { title: "Clear enough for new staff", body: "Guided forms, validation, and Hindi meanings beside labels on the LR form." },
    { title: "Each company's data stays separate", body: "Records are visible only after signing in to that company's account." },
  ],
  limits: [
    "It does not track vehicles by GPS.",
    "Delivery status is entered by your team.",
  ],
} as const;

export const contactCopy = {
  headline: "Talk to us",
  intro: "Questions before you sign up, or stuck on something after? Reach us on a channel below.",
  /** Shown when no support channel env var is set. */
  noChannels: "Support details have not been published yet. Once you are signed in you can reach us from your dashboard.",
  newHere: "New to TransportDesk?",
} as const;

/* -------------------------------------------------------------------------- */
/* Auth side panel                                                            */
/* -------------------------------------------------------------------------- */

export const authPanel = {
  headline: "Your LRs, bills and ledgers in one place.",
  points: [
    "Create and print LRs in the layout you prefer",
    "Raise GST freight bills from delivered consignments",
    "Your company's records stay private to your account",
  ],
} as const;

/** Content that still needs the owner's input before launch. Nothing here is invented. */
export const openContentQuestions = [
  "Pricing: the code has none. Add a Pricing section only if there is a real plan.",
  "Support channels: set NEXT_PUBLIC_SUPPORT_EMAIL / PHONE / WHATSAPP, or Contact shows its empty state.",
  "Photos: choose which truck photos are cleared for public use (office photos show a named company).",
  "Founder or company story for About, if wanted.",
  "Legal pages (Terms, Privacy) are not linked in the footer yet.",
] as const;
