import assert from "node:assert/strict";
import test from "node:test";

import {
  ASSISTANT_MAX_RECOMMENDED_PRODUCTS,
  ASSISTANT_MESSAGE_MAX_LENGTH,
  ASSISTANT_NETWORK_ERROR_MESSAGE,
  ASSISTANT_PROMPT_SUGGESTIONS,
  GroceryAssistantError,
  buildGroceryAssistantRequestBody,
  createGroceryAssistantHttpError,
  extractAssistantErrorMessage,
  parseGroceryAssistantSuccessResponse,
  requestGroceryAssistant,
} from "../src/lib/grocery-assistant.ts";

const PRODUCT_ONE_ID = "65f1a2b3c4d5e6f7a8b9c0d1";
const PRODUCT_TWO_ID = "65f1a2b3c4d5e6f7a8b9c0d2";

function validProduct(overrides = {}) {
  return {
    id: PRODUCT_ONE_ID,
    productName: "Organic Bananas",
    description: "Fresh organic bananas.",
    imageUrl: "https://example.com/bananas.jpg",
    categoryId: "65f1a2b3c4d5e6f7a8b9c0d3",
    categoryName: "Fruits",
    storeId: "65f1a2b3c4d5e6f7a8b9c0d4",
    storeName: "GreenBasket Fresh",
    regularPrice: 2.5,
    discountedPrice: 2,
    price: 2,
    unit: "kg",
    stockQuantity: 12,
    availability: "in_stock",
    ...overrides,
  };
}

function validPayload(overrides = {}) {
  return {
    status: "success",
    data: {
      message: "Here are some healthy breakfast ideas.",
      needsClarification: false,
      recommendedProducts: [validProduct()],
      ...overrides,
    },
  };
}

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

test("assistant request body contains only the trimmed message", () => {
  const raw = buildGroceryAssistantRequestBody("  I need milk  ");
  const parsed = JSON.parse(raw);

  assert.deepEqual(Object.keys(parsed), ["message"]);
  assert.equal(parsed.message, "I need milk");
  assert.equal(raw, JSON.stringify({ message: "I need milk" }));

  const maxLengthMessage = "a".repeat(ASSISTANT_MESSAGE_MAX_LENGTH);
  assert.equal(
    JSON.parse(buildGroceryAssistantRequestBody(maxLengthMessage)).message,
    maxLengthMessage
  );
});

test("assistant request body rejects empty and oversized messages", () => {
  for (const value of ["", "   ", "\n\t", null, undefined]) {
    assert.throws(
      () => buildGroceryAssistantRequestBody(value),
      (error) =>
        error instanceof GroceryAssistantError &&
        error.code === "VALIDATION" &&
        error.status === undefined
    );
  }

  assert.throws(
    () =>
      buildGroceryAssistantRequestBody(
        "a".repeat(ASSISTANT_MESSAGE_MAX_LENGTH + 1)
      ),
    (error) =>
      error instanceof GroceryAssistantError && error.code === "VALIDATION"
  );
});

test("prompt suggestions are unique, non-empty grocery prompts", () => {
  assert.ok(ASSISTANT_PROMPT_SUGGESTIONS.length >= 3);
  assert.equal(
    new Set(ASSISTANT_PROMPT_SUGGESTIONS).size,
    ASSISTANT_PROMPT_SUGGESTIONS.length
  );

  for (const suggestion of ASSISTANT_PROMPT_SUGGESTIONS) {
    assert.equal(typeof suggestion, "string");
    assert.ok(suggestion.trim().length > 0);
    assert.ok(suggestion.length <= ASSISTANT_MESSAGE_MAX_LENGTH);
  }
});

test("success response parser returns normalized assistant data", () => {
  const result = parseGroceryAssistantSuccessResponse(validPayload());

  assert.deepEqual(result, {
    message: "Here are some healthy breakfast ideas.",
    needsClarification: false,
    recommendedProducts: [validProduct()],
  });
});

test("success response parser accepts clarification and nullable discount", () => {
  const result = parseGroceryAssistantSuccessResponse(
    validPayload({
      message: "  What is your budget?  ",
      needsClarification: true,
      recommendedProducts: [
        validProduct({
          id: PRODUCT_TWO_ID,
          productName: "Rolled Oats",
          discountedPrice: null,
          price: 3.75,
          regularPrice: 3.75,
          categoryName: null,
          availability: "out_of_stock",
          stockQuantity: 0,
        }),
      ],
    })
  );

  assert.equal(result.message, "What is your budget?");
  assert.equal(result.needsClarification, true);
  assert.equal(result.recommendedProducts.length, 1);
  assert.equal(result.recommendedProducts[0].discountedPrice, null);
  assert.equal(result.recommendedProducts[0].categoryName, null);
  assert.equal(result.recommendedProducts[0].availability, "out_of_stock");
});

test("success response parser skips malformed, duplicate and excess recommendations", () => {
  const recommendations = [
    validProduct(),
    validProduct(),
    { ...validProduct(), id: "" },
    { ...validProduct(), id: PRODUCT_TWO_ID, productName: "  " },
    { ...validProduct(), id: PRODUCT_TWO_ID, regularPrice: "free" },
    { ...validProduct(), id: PRODUCT_TWO_ID, availability: "maybe" },
    null,
    "not a product",
    ...Array.from({ length: 12 }, (_, index) =>
      validProduct({ id: `product-${index}`, productName: `Product ${index}` })
    ),
  ];
  const result = parseGroceryAssistantSuccessResponse(
    validPayload({ recommendedProducts: recommendations })
  );

  assert.equal(
    result.recommendedProducts.length,
    ASSISTANT_MAX_RECOMMENDED_PRODUCTS
  );
  assert.equal(result.recommendedProducts[0].id, PRODUCT_ONE_ID);
  assert.equal(result.recommendedProducts[1].id, "product-0");
  assert.equal(
    new Set(result.recommendedProducts.map((product) => product.id)).size,
    ASSISTANT_MAX_RECOMMENDED_PRODUCTS
  );
});

test("success response parser rejects invalid envelopes as INVALID_RESPONSE", () => {
  const invalidPayloads = [
    null,
    undefined,
    [],
    {},
    { status: "error", data: validPayload().data },
    { status: "success" },
    { status: "success", data: null },
    validPayload({ message: "   " }),
    validPayload({ message: "a".repeat(2001) }),
    validPayload({ needsClarification: "false" }),
    validPayload({ recommendedProducts: null }),
    validPayload({ recommendedProducts: {} }),
  ];

  for (const payload of invalidPayloads) {
    assert.throws(
      () => parseGroceryAssistantSuccessResponse(payload),
      (error) =>
        error instanceof GroceryAssistantError &&
        error.code === "INVALID_RESPONSE" &&
        error.status === 200
    );
  }
});

test("HTTP status errors map 401, 403, 429, 502, 503, 504 and fallbacks", () => {
  const cases = [
    [401, "UNAUTHORIZED", /session has expired/i],
    [403, "FORBIDDEN", /customer accounts/i],
    [404, "NOT_FOUND", /not available on this server/i],
    [429, "RATE_LIMITED", /too many requests/i],
    [502, "UPSTREAM", /could not complete your request/i],
    [503, "UNAVAILABLE", /temporarily unavailable/i],
    [504, "TIMEOUT", /took too long/i],
    [500, "SERVER", /returned an error \(500\)/i],
    [400, "VALIDATION", /could not process that message/i],
  ];

  for (const [status, code, messagePattern] of cases) {
    const error = createGroceryAssistantHttpError(status);
    assert.ok(error instanceof GroceryAssistantError);
    assert.equal(error.code, code, `status ${status} code`);
    assert.equal(error.status, status);
    assert.match(error.message, messagePattern);
  }

  for (const status of [429, 502, 503, 504, 400, 500]) {
    const error = createGroceryAssistantHttpError(
      status,
      "  Safe backend explanation.  "
    );
    assert.equal(error.message, "Safe backend explanation.");
  }

  const unauthorized = createGroceryAssistantHttpError(401, "raw detail");
  assert.doesNotMatch(unauthorized.message, /raw detail/);
  const forbidden = createGroceryAssistantHttpError(403, "raw detail");
  assert.doesNotMatch(forbidden.message, /raw detail/);

  const longMessage = createGroceryAssistantHttpError(503, "x".repeat(700));
  assert.equal(longMessage.message.length, 500);
});

test("backend error message extraction ignores non-string values", () => {
  assert.equal(
    extractAssistantErrorMessage({ status: "error", message: "  Busy now.  " }),
    "Busy now."
  );
  assert.equal(extractAssistantErrorMessage({ message: 42 }), "");
  assert.equal(extractAssistantErrorMessage({ message: ["nope"] }), "");
  assert.equal(extractAssistantErrorMessage("not json"), "");
  assert.equal(extractAssistantErrorMessage(null), "");
});

test("mocked fetch integration: sends expected request and parses success", async () => {
  const calls = [];
  const fetchImpl = async (url, init) => {
    calls.push({ url, init });
    return jsonResponse(validPayload());
  };

  const result = await requestGroceryAssistant("  healthy breakfast ideas ", {
    baseUrl: "http://localhost:5000/api/",
    fetchImpl,
  });

  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "http://localhost:5000/api/ai/grocery-assistant");
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.credentials, "include");
  assert.equal(calls[0].init.cache, "no-store");
  assert.deepEqual(calls[0].init.headers, {
    Accept: "application/json",
    "Content-Type": "application/json",
  });
  assert.deepEqual(JSON.parse(calls[0].init.body), {
    message: "healthy breakfast ideas",
  });
  assert.equal(result.message, "Here are some healthy breakfast ideas.");
  assert.equal(result.recommendedProducts[0].id, PRODUCT_ONE_ID);
});

test("mocked fetch integration: maps 401, 403, 429, 502, 503, 504 responses", async () => {
  const statuses = [401, 403, 429, 502, 503, 504];

  for (const status of statuses) {
    const fetchImpl = async () =>
      jsonResponse({ status: "error", message: "Backend says no." }, status);

    await assert.rejects(
      requestGroceryAssistant("milk", {
        baseUrl: "http://localhost:5000/api",
        fetchImpl,
      }),
      (error) =>
        error instanceof GroceryAssistantError &&
        error.status === status &&
        error.message.length > 0
    );
  }
});

test("mocked fetch integration: handles non-JSON errors and invalid success bodies", async () => {
  const failingWithText = async () =>
    new Response("upstream failure", { status: 503 });
  await assert.rejects(
    requestGroceryAssistant("milk", {
      baseUrl: "http://localhost:5000/api",
      fetchImpl: failingWithText,
    }),
    (error) =>
      error instanceof GroceryAssistantError &&
      error.code === "UNAVAILABLE" &&
      /temporarily unavailable/i.test(error.message)
  );

  const invalidJsonSuccess = async () =>
    new Response("not json", { status: 200 });
  await assert.rejects(
    requestGroceryAssistant("milk", {
      baseUrl: "http://localhost:5000/api",
      fetchImpl: invalidJsonSuccess,
    }),
    (error) =>
      error instanceof GroceryAssistantError &&
      error.code === "INVALID_RESPONSE" &&
      error.status === 200
  );

  const unexpectedShape = async () =>
    jsonResponse({ status: "success", data: { message: "hi" } });
  await assert.rejects(
    requestGroceryAssistant("milk", {
      baseUrl: "http://localhost:5000/api",
      fetchImpl: unexpectedShape,
    }),
    (error) =>
      error instanceof GroceryAssistantError &&
      error.code === "INVALID_RESPONSE"
  );
});

test("mocked fetch integration: network failures and missing base URL", async () => {
  const rejectingFetch = async () => {
    throw new TypeError("Failed to fetch");
  };

  await assert.rejects(
    requestGroceryAssistant("milk", {
      baseUrl: "http://localhost:5000/api",
      fetchImpl: rejectingFetch,
    }),
    (error) =>
      error instanceof GroceryAssistantError &&
      error.code === "NETWORK" &&
      error.status === undefined &&
      error.message === ASSISTANT_NETWORK_ERROR_MESSAGE
  );

  let fetchCalled = false;
  const trackingFetch = async () => {
    fetchCalled = true;
    return jsonResponse(validPayload());
  };

  await assert.rejects(
    requestGroceryAssistant("milk", {
      baseUrl: "   ",
      fetchImpl: trackingFetch,
    }),
    (error) =>
      error instanceof GroceryAssistantError &&
      error.code === "CONFIGURATION"
  );
  assert.equal(fetchCalled, false);
});

test("mocked fetch integration: validation runs before any request and no API key is sent", async () => {
  let fetchCalled = false;
  const fetchImpl = async (url, init) => {
    fetchCalled = true;
    const body = JSON.parse(init.body);
    assert.deepEqual(Object.keys(body), ["message"]);
    assert.doesNotMatch(
      JSON.stringify(init),
      /gemini|api[_-]?key|authorization/i
    );
    assert.doesNotMatch(url, /gemini|api[_-]?key/i);
    return jsonResponse(validPayload());
  };

  await assert.rejects(
    requestGroceryAssistant("   ", {
      baseUrl: "http://localhost:5000/api",
      fetchImpl,
    }),
    (error) =>
      error instanceof GroceryAssistantError && error.code === "VALIDATION"
  );
  assert.equal(fetchCalled, false);

  await requestGroceryAssistant("milk", {
    baseUrl: "http://localhost:5000/api",
    fetchImpl,
  });
  assert.equal(fetchCalled, true);
});
