import { getApiErrorInfo } from "@/lib/api/errors";
import axios from "axios";
import type { BillingFormValues } from "@/lib/validations/billing";
import type { ChargeLine } from "@/lib/charges";
import type { LrStatus } from "@/lib/consignment-status";
import type { PodStatus } from "@/lib/pod-status";
import type { LrStage, StageCounts } from "@/lib/consignment-stage";

/** Proof-of-delivery fields. All optional: legacy records have none and read as Pending. */
export interface PodFields {
  podStatus?: PodStatus;
  podReceivedAt?: string | { $date: string } | null;
  podSubmittedAt?: string | { $date: string } | null;
  podSubmittedTo?: string;
  podRemarks?: string;
}

export interface ConsignmentRecord extends BillingFormValues, PodFields {
  _id: string;
  createdAt: string;
  updatedAt: string;
}

/** Mongo can serialize dates either as a plain ISO string or as extended-JSON `{ $date: "..." }`. */
/** The freight bill an LR is on, with its collection state (from the ledger's allocation logic). */
export interface LrBillSummary {
  billId: string;
  billNo: string;
  billDate: string;
  status: "Unpaid" | "Partial" | "Paid";
  paid: number;
  outstanding: number;
}

export type MongoDate = string | { $date: string } | null | undefined;

/**
 * Shape actually returned by GET /api/consignments/get — looser than
 * BillingFormValues since several fields (weights, packages, tax %) are
 * stored as free-text strings and may be partially filled on older records.
 */
export interface ConsignmentListItem extends PodFields {
  _id: string;
  /** Whole days a Delivered LR has waited for its POD; null when not waiting (list endpoint only). */
  podDaysPending?: number | null;
  /** Stored PDFs by variant; use freshPdfUrl() from @/lib/lr-pdf-url to check it is current. */
  pdfCache?: Record<string, { url: string; publicId?: string; sourceUpdatedAt: string }>;
  consignmentNumber: string;
  bookingDate?: MongoDate | null;
  cnsDate?: MongoDate | null;
  eWayBillNumber?: string;
  validUpTo?: MongoDate | null;
  invoiceNumber?: string;
  invoiceDate?: MongoDate | null;
  vehicleNumber?: string;
  from?: { location?: string; branch?: string; state?: string; gstin?: string };
  to?: { location?: string; branch?: string; state?: string; gstin?: string };
  consignor?: { name?: string; city?: string; state?: string; mobile?: string; gstin?: string };
  consignee?: { name?: string; city?: string; state?: string; mobile?: string; gstin?: string };
  shipment?: {
    packages?: string;
    packing?: string;
    description?: string;
    classification?: string;
    declaredValue?: string;
    invoiceNumber?: string;
    volume?: string;
    actualWeight?: string;
    chargeWeight?: string;
  };
  segment?: string;
  loadType?: string;
  charges?: Record<string, number> & { chargeLines?: ChargeLine[] };
  tax?: { type?: string; percentage?: number | "custom"; customPercentage?: number };
  payment?: {
    type?: string;
    billingParty?: string;
    billingAccount?: string;
    status?: string;
    receivedType?: string;
    receivedMoney?: string;
    receivedDate?: string;
    UTRNumber?: string;
    mrNumber?: string;
    mrDate?: string;
  };
  insurance?: {
    required?: boolean;
    company?: string;
    policyNumber?: string;
    amount?: number;
    date?: MongoDate | null;
    riskType?: string;
  };
  remarks?: string;
  internalNotes?: string;
  specialInstructions?: string;

  /** Missing on legacy records — treat as "Booked". */
  status?: LrStatus;
  statusHistory?: { status: LrStatus; at: MongoDate; by?: string; note?: string }[];
  deliveredAt?: MongoDate;
  cancelledAt?: MongoDate;
  cancelReason?: string;

  podUrl?: string;
  podFileName?: string;
  podUploadedAt?: MongoDate;
  /** Single trip stage (Booked … Paid), computed server-side from status, POD and the bill. */
  stage?: LrStage;
  /** The bill this LR is on; null / missing when unbilled. */
  billInfo?: LrBillSummary | null;
  /** Denormalised marker; `billInfo` is the authoritative value. */
  billing?: { billed?: boolean; billId?: string; billNo?: string; billedAt?: MongoDate };

  createdBy?: { name?: string };
  createdAt?: MongoDate;
  updatedAt?: MongoDate;
}

export type ConsignmentSort = "newest" | "oldest" | "booking_newest" | "booking_oldest" | "delivered_oldest";

export interface ConsignmentListParams {
  search?: string;
  status?: LrStatus;
  paymentStatus?: string;
  /** Legacy LRs with no POD status match "Pending". */
  podStatus?: PodStatus;
  segment?: string;
  /** Booking-date range, YYYY-MM-DD, inclusive. */
  from?: string;
  to?: string;
  fromCity?: string;
  toCity?: string;
  consignor?: string;
  consignee?: string;
  vehicle?: string;
  /** "Any" = the party is the consignor or the consignee (exact name match). */
  partyType?: "Consignor" | "Consignee" | "Any";
  partyName?: string;
  /** "true" hides LRs that are already on a freight bill. */
  excludeBilled?: "true";
  /** Trip stage, e.g. "POD Received" or "Partially Paid". */
  stage?: LrStage;
  sort?: ConsignmentSort;
  page?: number;
  limit?: number;
}

/** Per-status totals for the tab badges (respects every filter except status). */
export type ConsignmentCounts = { All: number; /** Delivered LRs still waiting for their POD. */ pendingPod: number } & Record<LrStatus, number> & {
  /** Trip-stage split for the same filters (absent on older servers). */
  stages?: StageCounts;
};

export interface ConsignmentListResponse {
  success: boolean;
  message: string;
  data: ConsignmentListItem[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  errors?: unknown;
}

const BASE_URL = "/api/admin/consignments";

/** Extracts a human-readable message from an axios error, falling back to a generic one. */
export function getApiErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  return getApiErrorInfo(error, fallback).message;
}

/** Fetch a paginated, filterable list of consignments. */
export async function listConsignments(params: ConsignmentListParams = {}): Promise<ConsignmentListResponse> {
  const { data } = await axios.get<ConsignmentListResponse>(`${BASE_URL}/get`, { params });
  return data;
}

/** Per-status counts for the same filters as the list (status itself is ignored). */
export async function getConsignmentCounts(
  params: Omit<ConsignmentListParams, "status" | "page" | "limit" | "sort"> = {}
): Promise<ConsignmentCounts> {
  const { data } = await axios.get<ApiResponse<ConsignmentCounts>>(`${BASE_URL}/counts`, { params });
  return data.data as ConsignmentCounts;
}

/** Fetch a single consignment by its Mongo id. */
export async function getConsignment(id: string): Promise<ConsignmentRecord> {
  const { data } = await axios.get<ApiResponse<ConsignmentRecord>>(`${BASE_URL}/get-one/${id}`);
  return data.data as ConsignmentRecord;
}

/** Create or reuse an unlisted public PDF URL for one LR copy type. */
export async function createPublicLrPdfLink(id: string, copyType = "transporter"): Promise<string> {
  const { data } = await axios.post<ApiResponse<{ url: string }>>(
    `${BASE_URL}/${encodeURIComponent(id)}/public-link`,
    null,
    { params: { copy_type: copyType } }
  );
  if (!data.success || !data.data?.url) {
    throw new Error(data.message || "Couldn't create a public LR link.");
  }
  return data.data.url;
}

/** Fetch a single consignment by its human-readable consignment number. */
export async function getConsignmentByNumber(consignmentNumber: string): Promise<ConsignmentRecord | null> {
  try {
    const { data } = await axios.get<ApiResponse<ConsignmentRecord>>(
      `${BASE_URL}/number/${encodeURIComponent(consignmentNumber)}`
    );
    return (data.data as ConsignmentRecord) ?? null;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) return null;
    throw error;
  }
}

/** Create a new consignment. */
export async function createConsignment(values: BillingFormValues): Promise<ConsignmentRecord> {
  const { data } = await axios.post<ApiResponse<ConsignmentRecord>>(`${BASE_URL}/create`, values);
  return data.data as ConsignmentRecord;
}

/** Replace an existing consignment's fields. */
export async function updateConsignment(id: string, values: BillingFormValues): Promise<ConsignmentRecord> {
  const { data } = await axios.put<ApiResponse<ConsignmentRecord>>(`${BASE_URL}/update/${id}`, values);
  return data.data as ConsignmentRecord;
}

/** Delete a consignment. */
export async function deleteConsignment(id: string): Promise<void> {
  await axios.delete(`${BASE_URL}/${id}`);
}