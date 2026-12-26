import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { proxyBackendRequest } from "../src/lib/backend-proxy.ts";

// Covers the authenticated admin catalog write endpoints and the Store
// Manager product update/delete endpoints that previously called the backend
// cross-origin:
//   POST    /api/categories                 (ADMIN)
//   PATCH   /api/categories/:categoryId     (ADMIN)
//   DELETE  /api/categories/:categoryId     (ADMIN)
//   POST    /api/stores                     (ADMIN)
//   PATCH   /api/stores/:storeId            (ADMIN)
//   POST    /api/products                   (ADMIN, STORE_MANAGER)
//   PATCH   /api/products/:productId        (ADMIN, STORE_MANAGER)
//   DELETE  /api/products/:productId        (ADMIN, STORE_MANAGER)
//   POST    /api/ai/grocery-assistant       (NORMAL_USER)
// Public GET catalog endpoints remain direct and are not proxied.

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

function readSource(relativePath) {
  return readFileSync(new URL(relativePath, import.meta.url), "utf8");
}

function getExportedFunctions(source) {
  const matches = [...source.matchAll(/^export (?:async )?function\s+(\w+)/gm)];
  const functions = new Map();

  for (let index = 0; index < matches.length; index += 1) {
    const match = matches[index];
    const end =
      index + 1 < matches.length ? matches[index + 1].index : source.length;
    functions.set(match[1], source.slice(match.index, end));
  }

  return functions;
}

test("all authenticated catalog services use the same-origin proxy", () => {
  const source = readSource("../src/services/catalog.ts");
  const functions = getExportedFunctions(source);
  const publicGetFunctions = new Set([
    "getCategories",
    "getProducts",
    "getAllProducts",
    "getProductById",
  ]);

  assert.ok(functions.size >= 20, "expected exported catalog services");

  for (const [name, body] of functions) {
    if (publicGetFunctions.has(name)) {
      assert.doesNotMatch(
        body,
        /sameOrigin:\s*true/,
        `${name} is public and must remain a direct backend GET`
      );
    } else if (
      name === "activateStoreManager" ||
      name === "deactivateStoreManager"
    ) {
      // These delegate to setStoreManagerActive, checked below.
      assert.match(body, /setStoreManagerActive\(/);
    } else {
      assert.match(
        body,
        /sameOrigin:\s*true/,
        `${name} must use the same-origin proxy so the session cookie is sent`
      );
    }
  }

  const helperStart = source.indexOf("async function setStoreManagerActive");
  const helperEnd = source.indexOf("export async function activateStoreManager");
  const helperSource = source.slice(helperStart, helperEnd);
  assert.match(helperSource, /sameOrigin:\s*true/);
});

test("grocery assistant service uses the same-origin proxy route", () => {
  const source = readSource("../src/services/assistant.ts");

  assert.match(source, /requestGroceryAssistant\(message,\s*\{\s*baseUrl:\s*"\/api"\s*\}\)/);
  assert.doesNotMatch(source, /NEXT_PUBLIC_API_URL/);
});

test("catalog and assistant proxy routes exist with encoded dynamic paths", () => {
  const routes = {
    categoriesPost: readSource("../src/app/api/categories/route.ts"),
    categoriesById: readSource(
      "../src/app/api/categories/[categoryId]/route.ts"
    ),
    storesPost: readSource("../src/app/api/stores/route.ts"),
    storesById: readSource("../src/app/api/stores/[storeId]/route.ts"),
    productsPost: readSource("../src/app/api/products/route.ts"),
    productsById: readSource("../src/app/api/products/[productId]/route.ts"),
    assistantPost: readSource(
      "../src/app/api/ai/grocery-assistant/route.ts"
    ),
  };

  assert.ok(
    routes.categoriesPost.includes(
      'proxyBackendRequest(request, "/categories")'
    )
  );
  assert.doesNotMatch(routes.categoriesPost, /export async function GET/);

  assert.match(routes.categoriesById, /export async function PATCH/);
  assert.match(routes.categoriesById, /export async function DELETE/);
  assert.match(routes.categoriesById, /encodeURIComponent\(categoryId\)/);

  assert.match(routes.storesPost, /export async function POST/);
  assert.ok(routes.storesPost.includes('proxyBackendRequest(request, "/stores")'));
  assert.match(routes.storesById, /export async function PATCH/);
  assert.match(routes.storesById, /encodeURIComponent\(storeId\)/);

  assert.ok(
    routes.productsPost.includes(
      'proxyBackendRequest(request, "/products")'
    )
  );
  assert.match(routes.productsById, /export async function PATCH/);
  assert.match(routes.productsById, /export async function DELETE/);
  assert.match(routes.productsById, /encodeURIComponent\(productId\)/);

  assert.ok(
    routes.assistantPost.includes(
      'proxyBackendRequest(request, "/ai/grocery-assistant")'
    )
  );
  assert.match(routes.assistantPost, /export async function POST/);
});

// Simulates the backend contract for the admin/store-manager write endpoints
// and the AI assistant: role checks return 401/403, ownership returns 403 for
// a Store Manager targeting another store's product, and allowed mutations
// preserve their backend status and body.
function stubBackend() {
  const calls = [];

  globalThis.fetch = async (url, init) => {
    const stringUrl = String(url);
    calls.push({ url: stringUrl, init });

    const cookie = init?.headers?.Cookie ?? "";
    const role = /session=([A-Z_]+)/.exec(cookie)?.[1];

    if (!role) {
      return jsonResponse(401, {
        status: "error",
        message: "Authentication is required.",
      });
    }

    const isAssistant = stringUrl.endsWith("/ai/grocery-assistant");
    const isProduct = /\/products(?:\/|$)/.test(stringUrl);
    const isAdminOnly = /\/categories|\/stores/.test(stringUrl);

    if (isAssistant) {
      if (role !== "NORMAL_USER") {
        return jsonResponse(403, {
          status: "error",
          message: "Insufficient permissions for this operation.",
        });
      }

      return jsonResponse(200, {
        status: "success",
        data: {
          message: "Try these products.",
          needsClarification: false,
          recommendedProducts: [],
        },
      });
    }

    if (isProduct) {
      if (role !== "ADMIN" && role !== "STORE_MANAGER") {
        return jsonResponse(403, {
          status: "error",
          message: "Insufficient permissions for this operation.",
        });
      }

      if (role === "STORE_MANAGER" && stringUrl.includes("other-store")) {
        return jsonResponse(403, {
          status: "error",
          message: "You do not have permission to update products for another store.",
        });
      }

      if (init?.method === "DELETE") {
        return jsonResponse(200, {
          status: "success",
          message: "Product deleted successfully.",
        });
      }

      return jsonResponse(200, {
        status: "success",
        data: {
          _id: "65f1a2b3c4d5e6f7a8b9c0d2",
          productName: "Updated Apples",
        },
      });
    }

    if (isAdminOnly) {
      if (role !== "ADMIN") {
        return jsonResponse(403, {
          status: "error",
          message: "Admin access is required.",
        });
      }

      if (stringUrl.endsWith("/categories") && init?.method === "POST") {
        return jsonResponse(201, {
          status: "success",
          data: { _id: "65f1a2b3c4d5e6f7a8b9c0d3", categoryName: "Fruits" },
        });
      }

      if (stringUrl.endsWith("/stores") && init?.method === "POST") {
        return jsonResponse(201, {
          status: "success",
          data: { _id: "65f1a2b3c4d5e6f7a8b9c0d4", storeName: "Fresh Store" },
        });
      }

      return jsonResponse(200, {
        status: "success",
        message: "Operation completed successfully.",
      });
    }

    return jsonResponse(404, { status: "error", message: "Route not found." });
  };

  return calls;
}

function apiRequest(path, { method = "POST", cookie, origin, body } = {}) {
  const headers = { "Content-Type": "application/json" };

  if (cookie) {
    headers.Cookie = cookie;
  }

  if (origin) {
    headers.Origin = origin;
  }

  return new Request(`${FRONTEND_ORIGIN}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body } : {}),
  });
}

test("admin category create/update/delete proxy forwards cookie, body, and status", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    const calls = stubBackend();
    const cookie = "better-auth.session_token=test-token; session=ADMIN";
    const createBody = JSON.stringify({ categoryName: "Fruits" });

    const createResponse = await proxyBackendRequest(
      apiRequest("/api/categories", {
        method: "POST",
        cookie,
        origin: FRONTEND_ORIGIN,
        body: createBody,
      }),
      "/categories"
    );
    assert.equal(createResponse.status, 201);
    assert.equal((await createResponse.json()).data.categoryName, "Fruits");

    const patchResponse = await proxyBackendRequest(
      apiRequest("/api/categories/abc", {
        method: "PATCH",
        cookie,
        origin: FRONTEND_ORIGIN,
        body: JSON.stringify({ description: "Updated" }),
      }),
      "/categories/abc"
    );
    assert.equal(patchResponse.status, 200);

    const deleteResponse = await proxyBackendRequest(
      apiRequest("/api/categories/abc", {
        method: "DELETE",
        cookie,
        origin: FRONTEND_ORIGIN,
      }),
      "/categories/abc"
    );
    assert.equal(deleteResponse.status, 200);

    assert.equal(calls.length, 3);
    assert.equal(calls[0].url, `${BACKEND_BASE_URL}/categories`);
    assert.equal(calls[0].init.body, createBody);
    assert.equal(calls[0].init.headers.Cookie, cookie);
    assert.equal(calls[1].init.method, "PATCH");
  } finally {
    restoreGlobals();
  }
});

test("admin store create/assign proxy forwards cookie, body, and status", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    const calls = stubBackend();
    const cookie = "better-auth.session_token=test-token; session=ADMIN";
    const createBody = JSON.stringify({ storeName: "Fresh Store" });

    const createResponse = await proxyBackendRequest(
      apiRequest("/api/stores", {
        method: "POST",
        cookie,
        origin: FRONTEND_ORIGIN,
        body: createBody,
      }),
      "/stores"
    );
    assert.equal(createResponse.status, 201);

    const assignResponse = await proxyBackendRequest(
      apiRequest("/api/stores/store-1", {
        method: "PATCH",
        cookie,
        origin: FRONTEND_ORIGIN,
        body: JSON.stringify({ storeManagerId: "manager-1" }),
      }),
      "/stores/store-1"
    );
    assert.equal(assignResponse.status, 200);
    assert.equal(calls[0].init.body, createBody);
    assert.equal(calls[1].init.method, "PATCH");
  } finally {
    restoreGlobals();
  }
});

test("product update/delete proxy preserves role and store ownership responses", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    stubBackend();

    const unauthenticated = await proxyBackendRequest(
      apiRequest("/api/products/p1", {
        method: "PATCH",
        origin: FRONTEND_ORIGIN,
        body: JSON.stringify({ stockQuantity: 5 }),
      }),
      "/products/p1"
    );
    assert.equal(unauthenticated.status, 401);

    const customer = await proxyBackendRequest(
      apiRequest("/api/products/p1", {
        method: "DELETE",
        cookie: "session=NORMAL_USER",
        origin: FRONTEND_ORIGIN,
      }),
      "/products/p1"
    );
    assert.equal(customer.status, 403);

    const ownStore = await proxyBackendRequest(
      apiRequest("/api/products/p1", {
        method: "PATCH",
        cookie: "session=STORE_MANAGER",
        origin: FRONTEND_ORIGIN,
        body: JSON.stringify({ stockQuantity: 5 }),
      }),
      "/products/p1"
    );
    assert.equal(ownStore.status, 200);

    const otherStore = await proxyBackendRequest(
      apiRequest("/api/products/other-store-product", {
        method: "DELETE",
        cookie: "session=STORE_MANAGER",
        origin: FRONTEND_ORIGIN,
      }),
      "/products/other-store-product"
    );
    assert.equal(otherStore.status, 403);
    assert.equal(
      (await otherStore.json()).message,
      "You do not have permission to update products for another store."
    );
  } finally {
    restoreGlobals();
  }
});

test("grocery assistant proxy preserves NORMAL_USER role checks and body", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    const calls = stubBackend();
    const messageBody = JSON.stringify({ message: "Suggest breakfast" });

    const unauthenticated = await proxyBackendRequest(
      apiRequest("/api/ai/grocery-assistant", {
        method: "POST",
        origin: FRONTEND_ORIGIN,
        body: messageBody,
      }),
      "/ai/grocery-assistant"
    );
    assert.equal(unauthenticated.status, 401);

    const admin = await proxyBackendRequest(
      apiRequest("/api/ai/grocery-assistant", {
        method: "POST",
        cookie: "session=ADMIN",
        origin: FRONTEND_ORIGIN,
        body: messageBody,
      }),
      "/ai/grocery-assistant"
    );
    assert.equal(admin.status, 403);

    const customer = await proxyBackendRequest(
      apiRequest("/api/ai/grocery-assistant", {
        method: "POST",
        cookie: "session=NORMAL_USER",
        origin: FRONTEND_ORIGIN,
        body: messageBody,
      }),
      "/ai/grocery-assistant"
    );
    assert.equal(customer.status, 200);
    assert.equal((await customer.json()).status, "success");
    assert.equal(calls.at(-1).init.body, messageBody);
  } finally {
    restoreGlobals();
  }
});

test("new proxy routes reject mismatched Origin without calling the backend", async () => {
  process.env.API_URL = BACKEND_BASE_URL;

  try {
    const calls = stubBackend();
    const paths = [
      ["/api/categories", "POST", "/categories"],
      ["/api/categories/abc", "PATCH", "/categories/abc"],
      ["/api/categories/abc", "DELETE", "/categories/abc"],
      ["/api/stores", "POST", "/stores"],
      ["/api/stores/s1", "PATCH", "/stores/s1"],
      ["/api/products", "POST", "/products"],
      ["/api/products/p1", "PATCH", "/products/p1"],
      ["/api/products/p1", "DELETE", "/products/p1"],
      ["/api/ai/grocery-assistant", "POST", "/ai/grocery-assistant"],
    ];

    for (const [path, method, backendPath] of paths) {
      const response = await proxyBackendRequest(
        apiRequest(path, {
          method,
          cookie: "session=ADMIN",
          origin: "https://evil.example",
          ...(method === "DELETE" ? {} : { body: "{}" }),
        }),
        backendPath
      );
      assert.equal(response.status, 403, `${method} ${path}`);
    }

    assert.equal(calls.length, 0);
  } finally {
    restoreGlobals();
  }
});
