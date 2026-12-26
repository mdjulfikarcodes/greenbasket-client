import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { proxyBackendRequest } from "../src/lib/backend-proxy.ts";

// Covers the STORE_MANAGER-only order endpoints used by the Store Manager
// Manage Orders page and Order Details dialog:
//   GET   /store-manager/orders?page&limit   (list + pagination)
//   GET   /store-manager/orders/:orderId     (details)
//   PATCH /store-manager/orders/:orderId/status (status update)
// All require an authenticated STORE_MANAGER session on the backend
// (requireAuth + requireRoles("STORE_MANAGER")). ADMIN and NORMAL_USER
// sessions must be rejected by the backend with 403.
//
// Note: src/services/catalog.ts cannot be imported by this plain-Node test
// harness (runtime "@/lib/payments" alias import), so the client same-origin
// wiring is guarded by a source check below, while proxy behavior (cookie
// forwarding, query/body forwarding, status preservation) is tested directly.

const FRONTEND_ORIGIN = "http://localhost:3000";
const BACKEND_BASE_URL = "http://backend.invalid/api";
const ORDER_ID = "6b2e4bea2df2abe36eaddb0e";
const originalFetch = globalThis.fetch;
const originalApiUrl = process.env.API_URL;
const originalPublicApiUrl = process.env.NEXT_PUBLIC_API_URL;

function restoreGlobals() {
  globalThis.fetch = originalFetch;

  if (originalApiUrl === undefined) {
    delete process.env.API_URL;
  } else {
    process.env.API_URL = originalApiUrl;
  }

  if (originalPublicApiUrl === undefined) {
    delete process.env.NEXT_PUBLIC_API_URL;
  } else {
    process.env.NEXT_PUBLIC_API_URL = originalPublicApiUrl;
  }
}

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// Simulates the backend contract for the store manager order routes:
// 401 without a session cookie, 403 for any non-STORE_MANAGER role,
// 200 for STORE_MANAGER.
function stubBackendWithStoreManagerChecks() {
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

    if (role !== "STORE_MANAGER") {
      return jsonResponse(403, {
        status: "error",
        message: "Insufficient permissions for this operation.",
      });
    }

    if (backendPath === "/store-manager/orders") {
      return jsonResponse(200, {
        status: "success",
        pagination: { total: 1, page: 1, limit: 10, totalPages: 1 },
        data: [{ _id: ORDER_ID }],
      });
    }

    if (backendPath === `/store-manager/orders/${ORDER_ID}`) {
      return jsonResponse(200, {
        status: "success",
        data: { _id: ORDER_ID, orderStatus: "PENDING" },
      });
    }

    if (backendPath === `/store-manager/orders/${ORDER_ID}/status`) {
      return jsonResponse(200, {
        status: "success",
        message: "Order status updated successfully.",
        data: { _id: ORDER_ID, orderStatus: "CONFIRMED" },
      });
    }

    return jsonResponse(404, {
      status: "error",
      message: "Route not found.",
    });
  };

  return calls;
}

const STORE_MANAGER_ORDER_ENDPOINTS = [
  {
    method: "GET",
    path: "/store-manager/orders?page=2&limit=10",
    body: undefined,
  },
  {
    method: "GET",
    path: `/store-manager/orders/${ORDER_ID}`,
    body: undefined,
  },
  {
    method: "PATCH",
    path: `/store-manager/orders/${ORDER_ID}/status`,
    body: JSON.stringify({ orderStatus: "CONFIRMED" }),
  },
];

function orderRequest({ method, path, body }, { cookie, origin = FRONTEND_ORIGIN } = {}) {
  const headers = {};

  if (cookie) {
    headers.Cookie = cookie;
  }

  if (origin) {
    headers.Origin = origin;
  }

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  return new Request(`${FRONTEND_ORIGIN}/api${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body } : {}),
  });
}

test("store manager order services are wired to same-origin proxy routes", () => {
  const catalogSource = readFileSync(
    new URL("../src/services/catalog.ts", import.meta.url),
    "utf8"
  );

  const segmentFor = (startMarker, endMarker) => {
    const start = catalogSource.indexOf(startMarker);
    assert.notEqual(start, -1, `missing ${startMarker}`);
    const end = endMarker
      ? catalogSource.indexOf(endMarker, start + startMarker.length)
      : catalogSource.length;
    assert.notEqual(end, -1, `missing ${endMarker} after ${startMarker}`);
    return catalogSource.slice(start, end);
  };

  assert.match(
    segmentFor(
      "export async function getStoreManagerOrders",
      "export async function getStoreManagerOrder("
    ),
    /\{ sameOrigin: true \}/
  );
  assert.match(
    segmentFor(
      "export async function getStoreManagerOrder(",
      "export async function updateStoreManagerOrderStatus"
    ),
    /\{ sameOrigin: true \}/
  );
  assert.match(
    segmentFor(
      "export async function updateStoreManagerOrderStatus",
      "function normalizeTransaction"
    ),
    /\{ sameOrigin: true \}/
  );
});

test("store manager order proxy routes forward to the fixed backend paths", () => {
  const listSource = readFileSync(
    new URL("../src/app/api/store-manager/orders/route.ts", import.meta.url),
    "utf8"
  );
  const detailsSource = readFileSync(
    new URL(
      "../src/app/api/store-manager/orders/[orderId]/route.ts",
      import.meta.url
    ),
    "utf8"
  );
  const statusSource = readFileSync(
    new URL(
      "../src/app/api/store-manager/orders/[orderId]/status/route.ts",
      import.meta.url
    ),
    "utf8"
  );

  assert.match(listSource, /export async function GET\(request: Request\)/);
  assert.match(listSource, /\["page", "limit"\]/);
  assert.ok(listSource.includes("`/store-manager/orders?${queryString}`"));
  assert.ok(listSource.includes('"/store-manager/orders"'));

  assert.match(detailsSource, /export async function GET\(/);
  assert.ok(
    detailsSource.includes(
      "`/store-manager/orders/${encodeURIComponent(orderId)}`"
    )
  );

  assert.match(statusSource, /export async function PATCH\(/);
  assert.ok(
    statusSource.includes(
      "`/store-manager/orders/${encodeURIComponent(orderId)}/status`"
    )
  );
});

test("proxy forwards STORE_MANAGER cookie and preserves 200 for order endpoints", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    const calls = stubBackendWithStoreManagerChecks();
    const cookie = "better-auth.session_token=test-token; session=STORE_MANAGER";

    for (const endpoint of STORE_MANAGER_ORDER_ENDPOINTS) {
      const response = await proxyBackendRequest(
        orderRequest(endpoint, { cookie }),
        endpoint.path
      );

      assert.equal(response.status, 200, `${endpoint.method} ${endpoint.path}`);

      const body = await response.json();
      assert.equal(body.status, "success");

      if (endpoint.path.startsWith("/store-manager/orders?")) {
        assert.equal(body.pagination.page, 1);
        assert.equal(body.data[0]._id, ORDER_ID);
      } else if (endpoint.method === "PATCH") {
        assert.equal(body.data.orderStatus, "CONFIRMED");
      } else {
        assert.equal(body.data._id, ORDER_ID);
      }

      const lastCall = calls.at(-1);
      assert.equal(lastCall.url, `${BACKEND_BASE_URL}${endpoint.path}`);
      assert.equal(lastCall.init.method, endpoint.method);
      assert.equal(lastCall.init.headers.Cookie, cookie);

      if (endpoint.body !== undefined) {
        assert.equal(lastCall.init.body, endpoint.body);
      } else {
        assert.equal(lastCall.init.body, undefined);
      }
    }
  } finally {
    restoreGlobals();
  }
});

test("proxy preserves backend 401 for unauthenticated store manager order calls", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    const calls = stubBackendWithStoreManagerChecks();

    for (const endpoint of STORE_MANAGER_ORDER_ENDPOINTS) {
      const response = await proxyBackendRequest(
        orderRequest(endpoint),
        endpoint.path
      );

      assert.equal(response.status, 401, `${endpoint.method} ${endpoint.path}`);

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

test("proxy preserves backend 403 for ADMIN and NORMAL_USER on store manager order endpoints", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    for (const role of ["ADMIN", "NORMAL_USER"]) {
      for (const endpoint of STORE_MANAGER_ORDER_ENDPOINTS) {
        const calls = stubBackendWithStoreManagerChecks();
        const cookie = `better-auth.session_token=test-token; session=${role}`;

        const response = await proxyBackendRequest(
          orderRequest(endpoint, { cookie }),
          endpoint.path
        );

        assert.equal(
          response.status,
          403,
          `${role} on ${endpoint.method} ${endpoint.path}`
        );

        const body = await response.json();
        assert.equal(body.message, "Insufficient permissions for this operation.");

        // The backend remains authoritative: the cookie reached it and the
        // backend rejected the role.
        assert.equal(calls.length, 1);
        assert.equal(calls[0].init.headers.Cookie, cookie);
      }
    }
  } finally {
    restoreGlobals();
  }
});

test("proxy rejects mismatched Origin on store manager status update without calling the backend", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    const calls = stubBackendWithStoreManagerChecks();
    const response = await proxyBackendRequest(
      orderRequest(STORE_MANAGER_ORDER_ENDPOINTS[2], {
        cookie: "better-auth.session_token=test-token; session=STORE_MANAGER",
        origin: "https://evil.example.com",
      }),
      STORE_MANAGER_ORDER_ENDPOINTS[2].path
    );

    assert.equal(response.status, 403);
    assert.equal(calls.length, 0);
  } finally {
    restoreGlobals();
  }
});
