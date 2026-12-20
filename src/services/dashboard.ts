import type {
  AdminDashboardOverview,
  CustomerDashboardOverview,
  StoreManagerDashboardOverview,
} from "@/types/dashboard";

export type DashboardOverviewErrorCode =
  | "CONFIGURATION"
  | "NETWORK"
  | "UNAUTHORIZED"
  | "NOT_AVAILABLE"
  | "SERVER"
  | "INVALID_RESPONSE";

export class DashboardOverviewError extends Error {
  readonly code: DashboardOverviewErrorCode;
  readonly status?: number;

  constructor(
    message: string,
    code: DashboardOverviewErrorCode,
    status?: number
  ) {
    super(message);
    this.name = "DashboardOverviewError";
    this.code = code;
    this.status = status;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

type OverviewPayloadParser<T> = (
  payload: Record<string, unknown>,
  status: number
) => T;

const STORE_MANAGER_OVERVIEW_FIELDS = [
  "totalProducts",
  "availableProducts",
  "lowStockProducts",
  "outOfStockProducts",
  "totalOrders",
  "pendingOrders",
  "completedOrders",
  "totalSales",
] as const;

function parseStoreManagerOverview(
  payload: Record<string, unknown>,
  status: number
): StoreManagerDashboardOverview {
  const stats: Partial<Record<(typeof STORE_MANAGER_OVERVIEW_FIELDS)[number], number>> = {};

  for (const field of STORE_MANAGER_OVERVIEW_FIELDS) {
    const value = payload[field];

    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new DashboardOverviewError(
        "The store manager overview API returned an incomplete or invalid statistics response.",
        "INVALID_RESPONSE",
        status
      );
    }

    stats[field] = value;
  }

  return stats as StoreManagerDashboardOverview;
}

async function requestDashboardOverview<T>(
  path: string,
  parse?: OverviewPayloadParser<T>
): Promise<T> {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");

  if (!baseUrl) {
    throw new DashboardOverviewError(
      "The backend API URL is not configured.",
      "CONFIGURATION"
    );
  }

  let response: Response;

  try {
    response = await fetch(`${baseUrl}${path}`, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });
  } catch {
    throw new DashboardOverviewError(
      "Unable to reach the GreenBasket API. Please check your connection and try again.",
      "NETWORK"
    );
  }

  if (response.status === 404) {
    throw new DashboardOverviewError(
      "This dashboard overview endpoint is not available yet.",
      "NOT_AVAILABLE",
      404
    );
  }

  if (response.status === 401 || response.status === 403) {
    throw new DashboardOverviewError(
      "Your session is not authorized to load this dashboard overview.",
      "UNAUTHORIZED",
      response.status
    );
  }

  if (!response.ok) {
    throw new DashboardOverviewError(
      `The server returned an error (${response.status}) while loading dashboard data.`,
      "SERVER",
      response.status
    );
  }

  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    throw new DashboardOverviewError(
      "The dashboard API returned an invalid response.",
      "INVALID_RESPONSE",
      response.status
    );
  }

  const normalizedPayload =
    isRecord(payload) && isRecord(payload.data) ? payload.data : payload;

  if (!isRecord(normalizedPayload)) {
    throw new DashboardOverviewError(
      "The dashboard API returned an unexpected response format.",
      "INVALID_RESPONSE",
      response.status
    );
  }

  return parse
    ? parse(normalizedPayload, response.status)
    : (normalizedPayload as T);
}

export function getAdminDashboardOverview(): Promise<AdminDashboardOverview> {
  return requestDashboardOverview<AdminDashboardOverview>(
    "/dashboard/admin/overview"
  );
}

export function getStoreManagerDashboardOverview(): Promise<StoreManagerDashboardOverview> {
  return requestDashboardOverview<StoreManagerDashboardOverview>(
    "/dashboard/store-manager/overview",
    parseStoreManagerOverview
  );
}

export function getCustomerDashboardOverview(): Promise<CustomerDashboardOverview> {
  return requestDashboardOverview<CustomerDashboardOverview>(
    "/dashboard/customer/overview"
  );
}
