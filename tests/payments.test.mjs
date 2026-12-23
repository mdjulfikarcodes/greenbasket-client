import assert from "node:assert/strict";
import test from "node:test";

import {
  buildPaymentInitRequestBody,
  getPaymentRedirectUrl,
  isSafePaymentGatewayUrl,
  normalizeReturnTransactionId,
  parsePaymentInitData,
  PAYMENT_METHOD_OPTIONS,
  PAYMENT_RESULT_CONTENT,
} from "../src/lib/payments.ts";

const ORDER_ID = "65f1a2b3c4d5e6f7a8b9c0d1";
const TRANSACTION_ID = "GB-TXN-20261223-ABCDEF123456";
const GATEWAY_URL =
  "https://sandbox.sslcommerz.com/gwprocess/v4/checkout/session-123?token=abc";

function validPayload(overrides = {}) {
  return {
    status: "success",
    message: "Payment initialized successfully.",
    data: {
      transactionId: TRANSACTION_ID,
      orderId: ORDER_ID,
      orderNumber: "GB-20261223-1234ABCD",
      amount: 125.5,
      currency: "BDT",
      paymentStatus: "PENDING",
      gatewayPageURL: GATEWAY_URL,
      ...overrides,
    },
  };
}

test("payment method options keep Cash on Delivery first and include Online Payment", () => {
  assert.deepEqual(
    PAYMENT_METHOD_OPTIONS.map((option) => option.value),
    ["CASH_ON_DELIVERY", "ONLINE_PAYMENT"]
  );
  assert.equal(PAYMENT_METHOD_OPTIONS[0].title, "Cash on Delivery");
  assert.equal(PAYMENT_METHOD_OPTIONS[1].title, "Online Payment");
  for (const option of PAYMENT_METHOD_OPTIONS) {
    assert.ok(option.description.length > 0);
  }
});

test("payment init request body contains only the backend orderId", () => {
  const raw = buildPaymentInitRequestBody(ORDER_ID);
  const parsed = JSON.parse(raw);

  assert.deepEqual(Object.keys(parsed), ["orderId"]);
  assert.equal(parsed.orderId, ORDER_ID);
  assert.equal(raw, JSON.stringify({ orderId: ORDER_ID }));
});

test("safe gateway URL validation accepts only HTTPS SSLCommerz checkout URLs", () => {
  assert.equal(isSafePaymentGatewayUrl(GATEWAY_URL), true);
  assert.equal(
    isSafePaymentGatewayUrl(
      "https://securepay.sslcommerz.com/gwprocess/v4/checkout/session"
    ),
    true
  );
  assert.equal(
    isSafePaymentGatewayUrl(
      "https://sandbox.sslcommerz.com:443/gwprocess/v4/checkout/session"
    ),
    true
  );

  const rejected = [
    "http://sandbox.sslcommerz.com/gwprocess/v4/checkout/session",
    "https://evil.example.com/gwprocess/v4/checkout/session",
    "https://evilsslcommerz.com/gwprocess/v4/checkout/session",
    "https://sslcommerz.com.evil.test/gwprocess/v4/checkout/session",
    "https://sslcommerz.com/gwprocess/v4/checkout/session",
    "https://checkout.sslcommerz.com/gwprocess/v4/checkout/session",
    "https://sandbox.sslcommerz.com.evil.test/gwprocess/v4/checkout/session",
    "https://user:pass@sandbox.sslcommerz.com/gwprocess/v4/checkout/session",
    "https://sandbox.sslcommerz.com:8443/gwprocess/v4/checkout/session",
    "javascript:alert(1)",
    "data:text/html,<p>not allowed</p>",
    "https://sandbox.sslcommerz.com/",
    "https://sandbox.sslcommerz.com",
    ` ${GATEWAY_URL}`,
    `${GATEWAY_URL} `,
    `${GATEWAY_URL}\n`,
    "not-a-url",
    "",
    "https://sandbox.sslcommerz.com/" + "a".repeat(2048),
    null,
    undefined,
    123,
    {},
  ];

  for (const value of rejected) {
    assert.equal(
      isSafePaymentGatewayUrl(value),
      false,
      `expected rejected gateway URL: ${String(value)}`
    );
  }
});

test("payment init parser accepts a valid backend response", () => {
  const result = parsePaymentInitData(validPayload(), ORDER_ID);

  assert.deepEqual(result, {
    ok: true,
    data: {
      transactionId: TRANSACTION_ID,
      orderId: ORDER_ID,
      orderNumber: "GB-20261223-1234ABCD",
      amount: 125.5,
      currency: "BDT",
      paymentStatus: "PENDING",
      gatewayPageURL: GATEWAY_URL,
    },
  });

  const nullOrderNumber = parsePaymentInitData(
    validPayload({ orderNumber: null }),
    ORDER_ID
  );
  assert.equal(nullOrderNumber.ok, true);
  if (nullOrderNumber.ok) {
    assert.equal(nullOrderNumber.data.orderNumber, null);
  }
});

test("payment init parser rejects unsafe, malformed, or mismatched responses", () => {
  assert.deepEqual(parsePaymentInitData(null, ORDER_ID), {
    ok: false,
    reason: "INVALID_RESPONSE",
  });
  assert.deepEqual(parsePaymentInitData({ status: "error", data: {} }, ORDER_ID), {
    ok: false,
    reason: "INVALID_RESPONSE",
  });
  assert.deepEqual(parsePaymentInitData({ status: "success", data: null }, ORDER_ID), {
    ok: false,
    reason: "INVALID_RESPONSE",
  });

  assert.deepEqual(
    parsePaymentInitData(validPayload({ orderId: "65f1a2b3c4d5e6f7a8b9c0d2" }), ORDER_ID),
    { ok: false, reason: "ORDER_MISMATCH" }
  );

  assert.deepEqual(
    parsePaymentInitData(
      validPayload({
        gatewayPageURL: "http://sandbox.sslcommerz.com/gwprocess/v4/checkout",
      }),
      ORDER_ID
    ),
    { ok: false, reason: "UNSAFE_GATEWAY_URL" }
  );
  assert.deepEqual(
    parsePaymentInitData(
      validPayload({
        gatewayPageURL: "https://evil.example.com/payment",
      }),
      ORDER_ID
    ),
    { ok: false, reason: "UNSAFE_GATEWAY_URL" }
  );

  const invalidDataOverrides = [
    { transactionId: "" },
    { transactionId: "bad\nid" },
    { orderNumber: "" },
    { orderNumber: 123 },
    { amount: 0 },
    { amount: -10 },
    { amount: "125.50" },
    { currency: "" },
    { currency: 123 },
    { paymentStatus: "PAID" },
    { paymentStatus: "FAILED" },
    { gatewayPageURL: "" },
    { gatewayPageURL: "   " },
    { gatewayPageURL: null },
  ];

  for (const overrides of invalidDataOverrides) {
    assert.deepEqual(
      parsePaymentInitData(validPayload(overrides), ORDER_ID),
      { ok: false, reason: "INVALID_RESPONSE" },
      `expected invalid payment data for ${JSON.stringify(overrides)}`
    );
  }
});

test("gateway redirect URL is revalidated and returned exactly unchanged", () => {
  const parsed = parsePaymentInitData(validPayload(), ORDER_ID);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(getPaymentRedirectUrl(parsed.data), GATEWAY_URL);
  }

  assert.equal(
    getPaymentRedirectUrl({ gatewayPageURL: "http://sandbox.sslcommerz.com/gwprocess" }),
    null
  );
  assert.equal(
    getPaymentRedirectUrl({ gatewayPageURL: "https://evil.example.com/pay" }),
    null
  );
});

test("return transaction references are sanitized for display only", () => {
  assert.equal(normalizeReturnTransactionId(TRANSACTION_ID), TRANSACTION_ID);
  assert.equal(normalizeReturnTransactionId(` ${TRANSACTION_ID} `), TRANSACTION_ID);
  assert.equal(normalizeReturnTransactionId("txn_01:ABC-2.3"), "txn_01:ABC-2.3");

  const rejected = [
    null,
    undefined,
    "",
    "   ",
    "<script>alert(1)</script>",
    "GB-TXN-123/../other",
    "GB-TXN-123 456",
    "GB-TXN-123\nPAID",
    "a".repeat(101),
  ];

  for (const value of rejected) {
    assert.equal(
      normalizeReturnTransactionId(value),
      null,
      `expected rejected return reference: ${String(value)}`
    );
  }
});

test("all payment result variants use neutral backend-verified messaging", () => {
  const variants = ["success", "failed", "cancelled", "pending"];

  assert.deepEqual(Object.keys(PAYMENT_RESULT_CONTENT).sort(), [...variants].sort());

  for (const variant of variants) {
    const content = PAYMENT_RESULT_CONTENT[variant];
    assert.ok(content.title.length > 0);
    assert.ok(content.message.length > 0);
    assert.ok(content.guidance.length > 0);
    assert.match(
      `${content.message} ${content.guidance}`,
      /backend|My Orders/i,
      `${variant} must direct users to backend-confirmed status`
    );
  }

  assert.match(PAYMENT_RESULT_CONTENT.success.message, /does not confirm payment/i);
  assert.match(PAYMENT_RESULT_CONTENT.success.guidance, /My Orders/);
  assert.match(PAYMENT_RESULT_CONTENT.failed.guidance, /Checkout/);
  assert.match(PAYMENT_RESULT_CONTENT.cancelled.guidance, /cart items are kept/i);
  assert.match(PAYMENT_RESULT_CONTENT.pending.title, /pending/i);
});
