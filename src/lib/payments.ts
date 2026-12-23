import type { PaymentInitData, PaymentMethod } from "../types/catalog";

export type PaymentResultVariant = "success" | "failed" | "cancelled" | "pending";

export type PaymentInitParseResult =
  | { ok: true; data: PaymentInitData }
  | {
      ok: false;
      reason: "INVALID_RESPONSE" | "UNSAFE_GATEWAY_URL" | "ORDER_MISMATCH";
    };

export interface PaymentMethodOption {
  value: PaymentMethod;
  title: string;
  description: string;
}

export interface PaymentResultContent {
  title: string;
  message: string;
  guidance: string;
}

const PAYMENT_GATEWAY_HOSTNAMES = new Set([
  "sandbox.sslcommerz.com",
  "securepay.sslcommerz.com",
]);

const PAYMENT_GATEWAY_MAX_URL_LENGTH = 2048;
const TRANSACTION_ID_MAX_LENGTH = 100;
const TRANSACTION_ID_PATTERN = /^[A-Za-z0-9._:-]{1,100}$/;
const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001F\u007F]/;

export const PAYMENT_METHOD_OPTIONS: readonly PaymentMethodOption[] = [
  {
    value: "CASH_ON_DELIVERY",
    title: "Cash on Delivery",
    description:
      "Pay in cash when your order arrives. Your order is placed immediately with payment pending.",
  },
  {
    value: "ONLINE_PAYMENT",
    title: "Online Payment",
    description:
      "Create your order, then continue to the secure SSLCommerz gateway. Your cart is kept until the backend verifies payment.",
  },
];

export const PAYMENT_RESULT_CONTENT: Record<
  PaymentResultVariant,
  PaymentResultContent
> = {
  success: {
    title: "Payment return received",
    message:
      "Your browser returned from the online payment step. This page does not confirm payment; the backend verifies the result with the payment provider before updating your order.",
    guidance:
      "Check My Orders for the latest payment and order status. Keep the transaction reference below if you need support.",
  },
  failed: {
    title: "Payment not completed",
    message:
      "The online payment flow returned to the failure result page. This page alone does not confirm whether any payment was attempted or completed; the backend owns the final payment and order status.",
    guidance:
      "Check My Orders for the latest status. If items remain in your cart, you can return to Checkout and try again.",
  },
  cancelled: {
    title: "Payment cancelled",
    message:
      "You returned from the payment gateway before completing the online payment. This page does not confirm a payment or a final order status.",
    guidance:
      "Your cart items are kept so you can try again. Check My Orders for the latest order and payment status.",
  },
  pending: {
    title: "Payment pending verification",
    message:
      "The online payment result is pending backend verification. This page does not confirm that payment succeeded or failed.",
    guidance:
      "Please check My Orders for the latest payment status before retrying.",
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Accepts only absolute HTTPS SSLCommerz gateway URLs on the standard port
 * without embedded credentials. The returned value is the exact backend URL;
 * callers must redirect to it without modifying or reconstructing it.
 */
export function isSafePaymentGatewayUrl(value: unknown): value is string {
  if (typeof value !== "string") {
    return false;
  }

  if (
    value.length === 0 ||
    value.length > PAYMENT_GATEWAY_MAX_URL_LENGTH ||
    value !== value.trim() ||
    CONTROL_CHARACTER_PATTERN.test(value)
  ) {
    return false;
  }

  let parsed: URL;

  try {
    parsed = new URL(value);
  } catch {
    return false;
  }

  const hostname = parsed.hostname.toLowerCase();
  const isSslCommerzGatewayHostname =
    PAYMENT_GATEWAY_HOSTNAMES.has(hostname);

  return (
    parsed.protocol === "https:" &&
    isSslCommerzGatewayHostname &&
    (parsed.port === "" || parsed.port === "443") &&
    parsed.username === "" &&
    parsed.password === "" &&
    parsed.pathname !== "" &&
    parsed.pathname !== "/"
  );
}

/**
 * Validates the backend payment initialization envelope and payload before the
 * browser is allowed to navigate to the returned gateway URL.
 */
export function parsePaymentInitData(
  payload: unknown,
  expectedOrderId: string
): PaymentInitParseResult {
  if (
    !isRecord(payload) ||
    payload.status !== "success" ||
    !isRecord(payload.data)
  ) {
    return { ok: false, reason: "INVALID_RESPONSE" };
  }

  const data = payload.data;
  const {
    transactionId,
    orderId,
    orderNumber,
    amount,
    currency,
    paymentStatus,
    gatewayPageURL,
  } = data;

  if (
    typeof orderId !== "string" ||
    orderId.length === 0 ||
    orderId.trim() !== orderId ||
    CONTROL_CHARACTER_PATTERN.test(orderId)
  ) {
    return { ok: false, reason: "INVALID_RESPONSE" };
  }

  if (orderId !== expectedOrderId) {
    return { ok: false, reason: "ORDER_MISMATCH" };
  }

  if (
    typeof transactionId !== "string" ||
    transactionId.length === 0 ||
    transactionId.length > TRANSACTION_ID_MAX_LENGTH ||
    transactionId !== transactionId.trim() ||
    CONTROL_CHARACTER_PATTERN.test(transactionId) ||
    !(
      orderNumber === null ||
      (typeof orderNumber === "string" &&
        orderNumber.trim().length > 0 &&
        orderNumber.length <= TRANSACTION_ID_MAX_LENGTH)
    ) ||
    typeof amount !== "number" ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    typeof currency !== "string" ||
    currency.trim().length === 0 ||
    currency.length > 10 ||
    paymentStatus !== "PENDING"
  ) {
    return { ok: false, reason: "INVALID_RESPONSE" };
  }

  if (typeof gatewayPageURL !== "string" || gatewayPageURL.trim().length === 0) {
    return { ok: false, reason: "INVALID_RESPONSE" };
  }

  if (!isSafePaymentGatewayUrl(gatewayPageURL)) {
    return { ok: false, reason: "UNSAFE_GATEWAY_URL" };
  }

  return {
    ok: true,
    data: {
      transactionId,
      orderId,
      orderNumber: orderNumber === null ? null : orderNumber,
      amount,
      currency,
      paymentStatus: "PENDING",
      gatewayPageURL,
    },
  };
}

/**
 * Builds the exact payment-init request body. Only the backend order ID is
 * ever sent; amounts, currency, customer data, and status are server-owned.
 */
export function buildPaymentInitRequestBody(orderId: string): string {
  return JSON.stringify({ orderId });
}

/**
 * Re-checks the backend gateway URL immediately before browser navigation.
 */
export function getPaymentRedirectUrl(
  payment: Pick<PaymentInitData, "gatewayPageURL">
): string | null {
  return isSafePaymentGatewayUrl(payment.gatewayPageURL)
    ? payment.gatewayPageURL
    : null;
}

/**
 * Reads an untrusted `transactionId` query value for display only. Values that
 * are overly long, contain control characters, or use unexpected characters
 * are ignored rather than rendered.
 */
export function normalizeReturnTransactionId(
  value: string | null | undefined
): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  return TRANSACTION_ID_PATTERN.test(trimmed) ? trimmed : null;
}
