import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { proxyBackendRequest } from "../src/lib/backend-proxy.ts";
import {
  DashboardOverviewError,
  getAdminDashboardOverview,
  getCustomerDashboardOverview,
  getStoreManagerDashboardOverview,
} from "../src/services/dashboard.ts";

const FRONTEND_ORIGIN = "http://localhost:3000";
const BACKEND_BASE_URL = "http://backend.invalid/api";
const originalFetch = globalThis.fetch;
const originalApiUrl = process.env.API_URL;
const originalPublicApiUrl = process.env.NEXT_PUBLIC_API_URL;

function restoreEnv(name, originalValue) {
  if (originalValue === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = originalValue;
  }
}

function restoreGlobals() {
  globalThis.fetch = originalFetch;
  restoreEnv("API_URL", originalApiUrl);
  restoreEnv("NEXT_PUBLIC_API_URL", originalPublicApiUrl);
}

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function stubFetch(handler) {
  const calls = [];

  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });
    return handler(String(url), init);
  };

  return calls;
}

// ---------------------------------------------------------------------------
// Client services: dashboard overviews must go to same-origin proxy routes.
// ---------------------------------------------------------------------------

const VALID_CHART = {
  title: "Order Trend",
  description: "Daily order volume.",
  data: [{ label: "Dec 25", value: 1 }],
};

const ADMIN_PAYLOAD = {
  status: "success",
  data: {
    totalCustomers: 1,
    totalStoreManagers: 2,
    totalStores: 3,
    totalProducts: 4,
    totalOrders: 5,
    pendingOrders: 6,
    deliveredOrders: 7,
    totalRevenue: 8,
    charts: [VALID_CHART],
  },
};

const STORE_MANAGER_PAYLOAD = {
  status: "success",
  data: {
    totalProducts: 1,
    availableProducts: 2,
    lowStockProducts: 3,
    outOfStockProducts: 4,
    totalOrders: 5,
    pendingOrders: 6,
    completedOrders: 7,
    totalSales: 8,
    charts: [VALID_CHART],
  },
};

const CUSTOMER_PAYLOAD = {
  status: "success",
  data: {
    totalOrders: 1,
    pendingOrders: 2,
    completedOrders: 3,
    cancelledOrders: 4,
    recentOrders: [],
    charts: [VALID_CHART],
  },
};

const SERVICE_CASES = [
  {
    name: "admin",
    fetcher: getAdminDashboardOverview,
    path: "/api/dashboard/admin/overview",
    payload: ADMIN_PAYLOAD,
    assertResult(result) {
      assert.equal(result.totalCustomers, 1);
      assert.equal(result.totalRevenue, 8);
    },
  },
  {
    name: "store manager",
    fetcher: getStoreManagerDashboardOverview,
    path: "/api/dashboard/store-manager/overview",
    payload: STORE_MANAGER_PAYLOAD,
    assertResult(result) {
      assert.equal(result.totalProducts, 1);
      assert.equal(result.totalSales, 8);
    },
  },
  {
    name: "customer",
    fetcher: getCustomerDashboardOverview,
    path: "/api/dashboard/customer/overview",
    payload: CUSTOMER_PAYLOAD,
    assertResult(result) {
      assert.equal(result.totalOrders, 1);
      assert.equal(result.cancelledOrders, 4);
      assert.deepEqual(result.recentOrders, []);
    },
  },
];

for (const serviceCase of SERVICE_CASES) {
  test(`${serviceCase.name} overview service uses the same-origin proxy route`, async () => {
    try {
      const calls = stubFetch(async () =>
        jsonResponse(200, serviceCase.payload)
      );

      const result = await serviceCase.fetcher();

      assert.equal(calls.length, 1);
      assert.equal(calls[0].url, serviceCase.path);
      assert.equal(calls[0].init.method, "GET");
      assert.equal(calls[0].init.credentials, "include");
      serviceCase.assertResult(result);
    } finally {
      restoreGlobals();
    }
  });
}

test("dashboard overview service preserves 401/403 authorization mapping", async () => {
  try {
    for (const status of [401, 403]) {
      stubFetch(async () =>
        jsonResponse(status, { status: "error", message: "Not authorized." })
      );

      await assert.rejects(
        getAdminDashboardOverview(),
        (error) =>
          error instanceof DashboardOverviewError &&
          error.code === "UNAUTHORIZED" &&
          error.status === status
      );
    }
  } finally {
    restoreGlobals();
  }
});

test("dashboard overview service surfaces the backend 401/403 reason", async () => {
  try {
    stubFetch(async () =>
      jsonResponse(403, {
        status: "error",
        message: "No store is assigned to this store manager account.",
      })
    );

    await assert.rejects(
      getStoreManagerDashboardOverview(),
      (error) =>
        error instanceof DashboardOverviewError &&
        error.code === "UNAUTHORIZED" &&
        error.status === 403 &&
        error.message ===
          "No store is assigned to this store manager account."
    );

    stubFetch(async () =>
      jsonResponse(401, {
        status: "error",
        message: "Authentication is required.",
      })
    );

    await assert.rejects(
      getStoreManagerDashboardOverview(),
      (error) =>
        error instanceof DashboardOverviewError &&
        error.code === "UNAUTHORIZED" &&
        error.status === 401 &&
        error.message === "Authentication is required."
    );
  } finally {
    restoreGlobals();
  }
});

test("dashboard overview service preserves 404 not-available mapping", async () => {
  try {
    stubFetch(async () =>
      jsonResponse(404, { status: "error", message: "Not found." })
    );

    await assert.rejects(
      getCustomerDashboardOverview(),
      (error) =>
        error instanceof DashboardOverviewError &&
        error.code === "NOT_AVAILABLE" &&
        error.status === 404
    );
  } finally {
    restoreGlobals();
  }
});

// ---------------------------------------------------------------------------
// Proxy helper: forwards the session cookie to the fixed backend path and
// preserves backend authorization outcomes (200/401/403).
// ---------------------------------------------------------------------------

const REQUIRED_ROLE_BY_PATH = {
  "/dashboard/admin/overview": "ADMIN",
  "/dashboard/store-manager/overview": "STORE_MANAGER",
  "/dashboard/customer/overview": "NORMAL_USER",
};

// Simulates the backend verifier contract: 401 without a session cookie,
// 403 when the session role does not match the endpoint's required role.
function stubBackendWithRoleChecks() {
  const calls = [];

  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });

    const backendPath = new URL(String(url)).pathname.replace(/^\/api/, "");
    const cookie = init?.headers?.Cookie ?? "";
    const role = /session=([A-Z_]+)/.exec(cookie)?.[1];

    if (!role) {
      return jsonResponse(401, {
        status: "error",
        message: "Authentication is required.",
      });
    }

    if (REQUIRED_ROLE_BY_PATH[backendPath] !== role) {
      return jsonResponse(403, {
        status: "error",
        message: "Insufficient permissions for this operation.",
      });
    }

    return jsonResponse(200, {
      status: "success",
      data: { role, path: backendPath },
    });
  };

  return calls;
}

function dashboardRequest(path, { cookie, origin = FRONTEND_ORIGIN } = {}) {
  const headers = {};

  if (cookie) {
    headers.Cookie = cookie;
  }

  if (origin) {
    headers.Origin = origin;
  }

  return new Request(`${FRONTEND_ORIGIN}/api${path}`, { headers });
}

test("proxy forwards the session cookie and preserves 200 for the authorized role", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    const calls = stubBackendWithRoleChecks();

    for (const [path, role] of Object.entries(REQUIRED_ROLE_BY_PATH)) {
      const cookie = `better-auth.session_token=test-token; session=${role}`;
      const response = await proxyBackendRequest(
        dashboardRequest(path, { cookie }),
        path
      );

      assert.equal(response.status, 200);

      const body = await response.json();
      assert.equal(body.status, "success");
      assert.equal(body.data.role, role);
      assert.equal(body.data.path, path);

      const lastCall = calls.at(-1);
      assert.equal(lastCall.url, `${BACKEND_BASE_URL}${path}`);
      assert.equal(lastCall.init.headers.Cookie, cookie);
    }
  } finally {
    restoreGlobals();
  }
});

test("proxy preserves backend 401 when no session cookie is sent", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    const calls = stubBackendWithRoleChecks();

    for (const path of Object.keys(REQUIRED_ROLE_BY_PATH)) {
      const response = await proxyBackendRequest(
        dashboardRequest(path),
        path
      );

      assert.equal(response.status, 401);

      const body = await response.json();
      assert.equal(body.message, "Authentication is required.");
    }

    for (const call of calls) {
      assert.equal(call.init.headers.Cookie, undefined);
    }
  } finally {
    restoreGlobals();
  }
});

test("proxy preserves backend 403 for incorrect roles", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    const cases = [
      ["/dashboard/admin/overview", "NORMAL_USER"],
      ["/dashboard/admin/overview", "STORE_MANAGER"],
      ["/dashboard/store-manager/overview", "ADMIN"],
      ["/dashboard/store-manager/overview", "NORMAL_USER"],
      ["/dashboard/customer/overview", "ADMIN"],
      ["/dashboard/customer/overview", "STORE_MANAGER"],
    ];

    for (const [path, role] of cases) {
      const calls = stubBackendWithRoleChecks();
      const cookie = `better-auth.session_token=test-token; session=${role}`;
      const response = await proxyBackendRequest(
        dashboardRequest(path, { cookie }),
        path
      );

      assert.equal(response.status, 403, `${role} on ${path}`);

      const body = await response.json();
      assert.equal(body.message, "Insufficient permissions for this operation.");

      // The request still reached the backend with the cookie forwarded;
      // the backend (not the proxy) made the authorization decision.
      assert.equal(calls.length, 1);
      assert.equal(calls[0].init.headers.Cookie, cookie);
    }
  } finally {
    restoreGlobals();
  }
});

test("proxy falls back to NEXT_PUBLIC_API_URL when API_URL is empty", async () => {
  process.env.API_URL = "  ";
  process.env.NEXT_PUBLIC_API_URL = BACKEND_BASE_URL;

  try {
    const calls = stubBackendWithRoleChecks();
    const cookie = "better-auth.session_token=test-token; session=ADMIN";
    const response = await proxyBackendRequest(
      dashboardRequest("/dashboard/admin/overview", { cookie }),
      "/dashboard/admin/overview"
    );

    assert.equal(response.status, 200);
    assert.equal(calls.length, 1);
    assert.equal(
      calls[0].url,
      `${BACKEND_BASE_URL}/dashboard/admin/overview`
    );
    assert.equal(calls[0].init.headers.Cookie, cookie);
  } finally {
    restoreGlobals();
  }
});

test("dashboard proxy route handlers forward to the fixed backend overview paths", () => {
  const expectedRoutes = {
    "src/app/api/dashboard/admin/overview/route.ts":
      "/dashboard/admin/overview",
    "src/app/api/dashboard/store-manager/overview/route.ts":
      "/dashboard/store-manager/overview",
    "src/app/api/dashboard/customer/overview/route.ts":
      "/dashboard/customer/overview",
  };

  for (const [relativePath, backendPath] of Object.entries(expectedRoutes)) {
    const source = readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");

    assert.match(source, /export async function GET\(request: Request\)/);
    assert.ok(
      source.includes(`proxyBackendRequest(request, "${backendPath}")`),
      `${relativePath} must proxy to ${backendPath}`
    );
  }
});

test("proxy rejects mismatched Origin without calling the backend", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    const calls = stubBackendWithRoleChecks();
    const response = await proxyBackendRequest(
      dashboardRequest("/dashboard/admin/overview", {
        cookie: "better-auth.session_token=test-token; session=ADMIN",
        origin: "https://evil.example.com",
      }),
      "/dashboard/admin/overview"
    );

    assert.equal(response.status, 403);
    assert.equal(calls.length, 0);
  } finally {
    restoreGlobals();
  }
});
