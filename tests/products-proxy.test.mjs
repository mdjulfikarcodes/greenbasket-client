import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { proxyBackendRequest } from "../src/lib/backend-proxy.ts";

// Covers the authenticated product creation endpoint used by the Store
// Manager Add Product page:
//   POST /products
// It requires an authenticated ADMIN or STORE_MANAGER session on the backend
// (requireAuth + requireRoles("ADMIN", "STORE_MANAGER")). The backend resolves
// the Store Manager's assigned store from the session and enforces store
// ownership. NORMAL_USER sessions must be rejected with 403.
//
// Note: src/services/catalog.ts cannot be imported by this plain-Node test
// harness (runtime "@/lib/payments" alias import), so the client same-origin
// wiring is guarded by a source check below, while proxy behavior (cookie
// forwarding, body forwarding, status preservation, Origin validation) is
// tested directly.

const FRONTEND_ORIGIN = "http://localhost:3000";
const BACKEND_BASE_URL = "http://backend.invalid/api";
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

const PRODUCT_CREATE_BODY = JSON.stringify({
  productName: "Fresh Apples",
  description: "Crisp red apples",
  imageUrl: "https://example.com/apples.jpg",
  categoryId: "65f1a2b3c4d5e6f7a8b9c0d1",
  regularPrice: 120,
  discountedPrice: 100,
  unit: "kg",
  stockQuantity: 25,
});

// Simulates the backend contract for POST /products: 401 without a session
// cookie, 403 for roles other than ADMIN/STORE_MANAGER, 201 for allowed roles.
function stubBackendWithProductRoleChecks() {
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

    if (role !== "ADMIN" && role !== "STORE_MANAGER") {
      return jsonResponse(403, {
        status: "error",
        message: "Insufficient permissions for this operation.",
      });
    }

    const parsedBody = JSON.parse(init.body);

    return jsonResponse(201, {
      status: "success",
      message: "Product created successfully.",
      data: {
        _id: "65f1a2b3c4d5e6f7a8b9c0d2",
        ...parsedBody,
      },
    });
  };

  return calls;
}

function productRequest({ cookie, origin = FRONTEND_ORIGIN } = {}) {
  const headers = {
    "Content-Type": "application/json",
  };

  if (cookie) {
    headers.Cookie = cookie;
  }

  if (origin) {
    headers.Origin = origin;
  }

  return new Request(`${FRONTEND_ORIGIN}/api/products`, {
    method: "POST",
    headers,
    body: PRODUCT_CREATE_BODY,
  });
}

test("createProduct service is wired to the same-origin products proxy", () => {
  const catalogSource = readFileSync(
    new URL("../src/services/catalog.ts", import.meta.url),
    "utf8"
  );

  const start = catalogSource.indexOf("export async function createProduct");
  assert.notEqual(start, -1, "missing createProduct");
  const end = catalogSource.indexOf("function parseCategoryResponse", start);
  assert.notEqual(end, -1, "missing parseCategoryResponse after createProduct");
  const createProductSource = catalogSource.slice(start, end);

  assert.match(createProductSource, /\/products/);
  assert.match(createProductSource, /method: "POST"/);
  assert.match(createProductSource, /parseProductResponse/);
  assert.match(createProductSource, /\{ sameOrigin: true \}/);
});

test("products proxy route forwards POST to the fixed backend path", () => {
  const routeSource = readFileSync(
    new URL("../src/app/api/products/route.ts", import.meta.url),
    "utf8"
  );

  assert.match(routeSource, /export async function POST\(request: Request\)/);
  assert.ok(routeSource.includes('proxyBackendRequest(request, "/products")'));
  // Public product GET requests must remain unchanged (handled directly by
  // the browser against the backend, not rewritten through this proxy route).
  assert.doesNotMatch(routeSource, /export async function GET/);
});

test("proxy forwards POST body and cookie and preserves backend 201", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    const calls = stubBackendWithProductRoleChecks();
    const cookie = "better-auth.session_token=test-token; session=STORE_MANAGER";

    const response = await proxyBackendRequest(productRequest({ cookie }), "/products");

    assert.equal(response.status, 201);

    const body = await response.json();
    assert.equal(body.status, "success");
    assert.equal(body.data.productName, "Fresh Apples");

    assert.equal(calls.length, 1);
    const call = calls[0];
    assert.equal(call.url, `${BACKEND_BASE_URL}/products`);
    assert.equal(call.init.method, "POST");
    assert.equal(call.init.headers.Cookie, cookie);
    assert.equal(call.init.headers["Content-Type"], "application/json");
    assert.equal(call.init.body, PRODUCT_CREATE_BODY);
  } finally {
    restoreGlobals();
  }
});

test("proxy preserves backend 401 for unauthenticated product creation", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    const calls = stubBackendWithProductRoleChecks();

    const response = await proxyBackendRequest(productRequest(), "/products");

    assert.equal(response.status, 401);

    const body = await response.json();
    assert.equal(body.message, "Authentication is required.");

    assert.equal(calls.length, 1);
    assert.equal(calls[0].init.headers.Cookie, undefined);
  } finally {
    restoreGlobals();
  }
});

test("proxy preserves backend 403 for wrong-role product creation", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    const calls = stubBackendWithProductRoleChecks();
    const cookie = "better-auth.session_token=test-token; session=NORMAL_USER";

    const response = await proxyBackendRequest(productRequest({ cookie }), "/products");

    assert.equal(response.status, 403);

    const body = await response.json();
    assert.equal(body.message, "Insufficient permissions for this operation.");

    // The backend remains authoritative: the cookie was forwarded and the
    // backend rejected the role.
    assert.equal(calls.length, 1);
    assert.equal(calls[0].init.headers.Cookie, cookie);
  } finally {
    restoreGlobals();
  }
});

test("proxy rejects mismatched Origin on product creation without calling the backend", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    const calls = stubBackendWithProductRoleChecks();

    const response = await proxyBackendRequest(
      productRequest({
        cookie: "better-auth.session_token=test-token; session=STORE_MANAGER",
        origin: "https://evil.example.com",
      }),
      "/products"
    );

    assert.equal(response.status, 403);
    assert.equal(calls.length, 0);
  } finally {
    restoreGlobals();
  }
});
