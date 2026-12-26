import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { proxyBackendRequest } from "../src/lib/backend-proxy.ts";

// Covers the ADMIN-only transaction endpoints used by the Admin Manage
// Transactions page:
//   GET /admin/transactions?page&limit&paymentStatus  (list, filters)
//   GET /admin/transactions/:transactionId            (details dialog)
// Both require an ADMIN session on the backend (requireAuth + requireAdmin).
// There are no transaction mutations; records are read-only.
//
// Note: src/services/catalog.ts cannot be imported by this plain-Node test
// harness (runtime "@/lib/payments" alias import), so the client
// same-origin wiring is guarded by a source check below, while proxy
// behavior (cookie forwarding, status preservation) is tested directly.

const FRONTEND_ORIGIN = "http://localhost:3000";
const BACKEND_BASE_URL = "http://backend.invalid/api";
const TRANSACTION_ID = "GB-TXN-20261225-ABCDEF123456";
const originalFetch = globalThis.fetch;
const originalApiUrl = process.env.API_URL;

function restoreGlobals() {
  globalThis.fetch = originalFetch;

  if (originalApiUrl === undefined) {
    delete process.env.API_URL;
  } else {
    process.env.API_URL = originalApiUrl;
  }
}

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// Simulates the backend contract: 401 without a session cookie, 403 for
// non-ADMIN roles, 200 for ADMIN.
function stubBackendWithAdminChecks() {
  const calls = [];

  globalThis.fetch = async (url, init) => {
    calls.push({ url: String(url), init });

    const cookie = init?.headers?.Cookie ?? "";
    const role = /session=([A-Z_]+)/.exec(cookie)?.[1];

    if (!role) {
      return jsonResponse(401, {
        status: "error",
        message: "Authentication is required.",
      });
    }

    if (role !== "ADMIN") {
      return jsonResponse(403, {
        status: "error",
        message: "Admin access is required.",
      });
    }

    return jsonResponse(200, { status: "success", data: { ok: true } });
  };

  return calls;
}

const ADMIN_TRANSACTION_ENDPOINTS = [
  { method: "GET", path: "/admin/transactions?page=2&limit=10&paymentStatus=PAID" },
  { method: "GET", path: `/admin/transactions/${TRANSACTION_ID}` },
];

function transactionRequest({ method, path }, { cookie, origin = FRONTEND_ORIGIN } = {}) {
  const headers = {};

  if (cookie) {
    headers.Cookie = cookie;
  }

  if (origin) {
    headers.Origin = origin;
  }

  return new Request(`${FRONTEND_ORIGIN}/api${path}`, { method, headers });
}

test("transaction services are wired to same-origin proxy routes", () => {
  const catalogSource = readFileSync(
    new URL("../src/services/catalog.ts", import.meta.url),
    "utf8"
  );

  const segmentFor = (startMarker, endMarker) => {
    const start = catalogSource.indexOf(startMarker);
    assert.notEqual(start, -1, `missing ${startMarker}`);
    const end = catalogSource.indexOf(endMarker, start + startMarker.length);
    assert.notEqual(end, -1, `missing ${endMarker} after ${startMarker}`);
    return catalogSource.slice(start, end);
  };

  assert.match(
    segmentFor(
      "export async function getAdminTransactions",
      "export async function getAdminTransaction("
    ),
    /\{ sameOrigin: true \}/
  );
  assert.match(
    segmentFor(
      "export async function getAdminTransaction(",
      "function normalizeCartItem"
    ),
    /\{ sameOrigin: true \}/
  );
});

test("proxy forwards ADMIN cookie and preserves 200 for transaction endpoints", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    const calls = stubBackendWithAdminChecks();
    const cookie = "better-auth.session_token=test-token; session=ADMIN";

    for (const endpoint of ADMIN_TRANSACTION_ENDPOINTS) {
      const response = await proxyBackendRequest(
        transactionRequest(endpoint, { cookie }),
        endpoint.path
      );

      assert.equal(response.status, 200, `${endpoint.method} ${endpoint.path}`);

      const body = await response.json();
      assert.equal(body.status, "success");

      const lastCall = calls.at(-1);
      assert.equal(lastCall.url, `${BACKEND_BASE_URL}${endpoint.path}`);
      assert.equal(lastCall.init.method, endpoint.method);
      assert.equal(lastCall.init.headers.Cookie, cookie);
    }
  } finally {
    restoreGlobals();
  }
});

test("proxy preserves backend 401 for unauthenticated transaction calls", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    const calls = stubBackendWithAdminChecks();

    for (const endpoint of ADMIN_TRANSACTION_ENDPOINTS) {
      const response = await proxyBackendRequest(
        transactionRequest(endpoint),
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

test("proxy preserves backend 403 for non-admin roles", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    for (const role of ["NORMAL_USER", "STORE_MANAGER"]) {
      for (const endpoint of ADMIN_TRANSACTION_ENDPOINTS) {
        const calls = stubBackendWithAdminChecks();
        const cookie = `better-auth.session_token=test-token; session=${role}`;

        const response = await proxyBackendRequest(
          transactionRequest(endpoint, { cookie }),
          endpoint.path
        );

        assert.equal(response.status, 403, `${role} on ${endpoint.method} ${endpoint.path}`);

        const body = await response.json();
        assert.equal(body.message, "Admin access is required.");

        assert.equal(calls.length, 1);
        assert.equal(calls[0].init.headers.Cookie, cookie);
      }
    }
  } finally {
    restoreGlobals();
  }
});

test("proxy rejects mismatched Origin without calling the backend", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    const calls = stubBackendWithAdminChecks();
    const response = await proxyBackendRequest(
      transactionRequest(ADMIN_TRANSACTION_ENDPOINTS[1], {
        cookie: "better-auth.session_token=test-token; session=ADMIN",
        origin: "https://evil.example.com",
      }),
      ADMIN_TRANSACTION_ENDPOINTS[1].path
    );

    assert.equal(response.status, 403);
    assert.equal(calls.length, 0);
  } finally {
    restoreGlobals();
  }
});
