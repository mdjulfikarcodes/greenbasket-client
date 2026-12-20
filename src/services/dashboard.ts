import type {
  AdminDashboardOverview,
  CustomerDashboardOverview,
  RecentCustomerOrder,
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

const ADMIN_OVERVIEW_FIELDS = [
  "totalCustomers",
  "totalStoreManagers",
  "totalStores",
  "totalProducts",
  "totalOrders",
  "pendingOrders",
  "deliveredOrders",
  "totalRevenue",
] as const;

function parseAdminOverview(
  payload: Record<string, unknown>,
  status: number
): AdminDashboardOverview {
  const stats = {} as Record<(typeof ADMIN_OVERVIEW_FIELDS)[number], number>;

  for (const field of ADMIN_OVERVIEW_FIELDS) {
    const value = payload[field];

    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new DashboardOverviewError(
        "The admin overview API returned an incomplete or invalid statistics response.",
        "INVALID_RESPONSE",
        status
      );
    }

    stats[field] = value;
  }

  return stats;
}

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

const CUSTOMER_OVERVIEW_FIELDS = [
  "totalOrders",
  "pendingOrders",
  "completedOrders",
  "cancelledOrders",
] as const;

const RECENT_CUSTOMER_ORDERS_LIMIT = 5;

function invalidCustomerOverview(status: number): DashboardOverviewError {
  return new DashboardOverviewError(
    "The customer overview API returned an incomplete or invalid response.",
    "INVALID_RESPONSE",
    status
  );
}

function parseRecentCustomerOrder(
  order: unknown,
  status: number
): RecentCustomerOrder {
  if (!isRecord(order)) {
    throw invalidCustomerOverview(status);
  }

  const { id, orderNumber, status: orderStatus, total, createdAt } = order;

  if (
    typeof id !== "string" ||
    typeof orderNumber !== "string" ||
    typeof orderStatus !== "string" ||
    typeof total !== "number" ||
    !Number.isFinite(total) ||
    typeof createdAt !== "string"
  ) {
    throw invalidCustomerOverview(status);
  }

  return { id, orderNumber, status: orderStatus, total, createdAt };
}

function parseCustomerOverview(
  payload: Record<string, unknown>,
  status: number
): CustomerDashboardOverview {
  const stats = {} as Record<(typeof CUSTOMER_OVERVIEW_FIELDS)[number], number>;

  for (const field of CUSTOMER_OVERVIEW_FIELDS) {
    const value = payload[field];

    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw invalidCustomerOverview(status);
    }

    stats[field] = value;
  }

  if (!Array.isArray(payload.recentOrders)) {
    throw invalidCustomerOverview(status);
  }

  const recentOrders = payload.recentOrders
    .slice(0, RECENT_CUSTOMER_ORDERS_LIMIT)
    .map((order) => parseRecentCustomerOrder(order, status));

  return { ...stats, recentOrders };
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
    "/dashboard/admin/overview",
    parseAdminOverview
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
    "/dashboard/customer/overview",
    parseCustomerOverview
  );
}
