import type {
  AdminDashboardOverview,
  CustomerDashboardOverview,
  DashboardChartPoint,
  DashboardChartSeriesPanel,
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

function isNonNegativeFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function parseChartPoint(
  point: unknown,
  invalid: () => DashboardOverviewError
): DashboardChartPoint {
  if (!isRecord(point)) {
    throw invalid();
  }

  const { label, value } = point;

  if (
    typeof label !== "string" ||
    !label.trim() ||
    !isNonNegativeFiniteNumber(value)
  ) {
    throw invalid();
  }

  return { label, value };
}

function parseCharts(
  payload: Record<string, unknown>,
  invalid: () => DashboardOverviewError
): DashboardChartSeriesPanel[] {
  if (!Array.isArray(payload.charts) || payload.charts.length === 0) {
    throw invalid();
  }

  return payload.charts.map((panel) => {
    if (!isRecord(panel)) {
      throw invalid();
    }

    const { title, description, data } = panel;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof description !== "string" ||
      !description.trim() ||
      !Array.isArray(data)
    ) {
      throw invalid();
    }

    return {
      title,
      description,
      data: data.map((point) => parseChartPoint(point, invalid)),
    };
  });
}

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

function invalidAdminOverview(status: number): DashboardOverviewError {
  return new DashboardOverviewError(
    "The admin overview API returned an incomplete or invalid statistics response.",
    "INVALID_RESPONSE",
    status
  );
}

function parseAdminOverview(
  payload: Record<string, unknown>,
  status: number
): AdminDashboardOverview {
  const stats = {} as Record<(typeof ADMIN_OVERVIEW_FIELDS)[number], number>;

  for (const field of ADMIN_OVERVIEW_FIELDS) {
    const value = payload[field];

    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw invalidAdminOverview(status);
    }

    stats[field] = value;
  }

  return {
    ...stats,
    charts: parseCharts(payload, () => invalidAdminOverview(status)),
  };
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
  const invalid = () =>
    new DashboardOverviewError(
      "The store manager overview API returned an incomplete or invalid statistics response.",
      "INVALID_RESPONSE",
      status
    );

  for (const field of STORE_MANAGER_OVERVIEW_FIELDS) {
    const value = payload[field];

    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw invalid();
    }

    stats[field] = value;
  }

  return {
    ...(stats as Record<
      (typeof STORE_MANAGER_OVERVIEW_FIELDS)[number],
      number
    >),
    charts: parseCharts(payload, invalid),
  };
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

  return {
    ...stats,
    recentOrders,
    charts: parseCharts(payload, () => invalidCustomerOverview(status)),
  };
}

async function readErrorMessage(response: Response): Promise<string | null> {
  try {
    const payload: unknown = await response.json();

    if (isRecord(payload) && typeof payload.message === "string") {
      const message = payload.message.trim();
      return message.length > 0 ? message : null;
    }
  } catch {
    // Ignore non-JSON error bodies and fall back to the generic message.
  }

  return null;
}

async function requestDashboardOverview<T>(
  path: string,
  parse?: OverviewPayloadParser<T>
): Promise<T> {
  let response: Response;

  try {
    // Same-origin Next.js proxy route (/api/dashboard/...): the browser
    // sends the frontend-hosted Better Auth session cookie, and the proxy
    // forwards it to the backend, whose role checks remain authoritative.
    // Direct cross-origin calls would arrive without the cookie (401).
    response = await fetch(`/api${path}`, {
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
    // Surface the backend's specific authorization reason (for example a
    // STORE_MANAGER account with no assigned store) without changing the
    // authoritative backend status/role checks.
    const backendMessage = await readErrorMessage(response);

    throw new DashboardOverviewError(
      backendMessage ??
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
