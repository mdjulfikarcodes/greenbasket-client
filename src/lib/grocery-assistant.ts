import type {
  GroceryAssistantAvailability,
  GroceryAssistantData,
  GroceryAssistantProduct,
} from "../types/assistant";

export const ASSISTANT_MESSAGE_MAX_LENGTH = 1000;
export const ASSISTANT_RESPONSE_MESSAGE_MAX_LENGTH = 2000;
export const ASSISTANT_MAX_RECOMMENDED_PRODUCTS = 8;
const ASSISTANT_ERROR_MESSAGE_MAX_LENGTH = 500;

export const ASSISTANT_PROMPT_SUGGESTIONS = [
  "Suggest a healthy breakfast under $15",
  "What are some good protein sources for a vegetarian meal?",
  "Help me plan a weekly grocery list for a family of four",
  "I want to make a fresh salad - what should I pick up?",
] as const;

export const ASSISTANT_DEFAULT_ERROR_MESSAGE =
  "The AI grocery assistant could not answer right now. Please try again.";

export const ASSISTANT_NETWORK_ERROR_MESSAGE =
  "Unable to reach the GreenBasket API. Check your connection and try again.";

export const ASSISTANT_INVALID_RESPONSE_MESSAGE =
  "The AI grocery assistant returned an unexpected response. Please try again.";

export type GroceryAssistantErrorCode =
  | "CONFIGURATION"
  | "NETWORK"
  | "VALIDATION"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "UPSTREAM"
  | "UNAVAILABLE"
  | "TIMEOUT"
  | "SERVER"
  | "INVALID_RESPONSE";

export class GroceryAssistantError extends Error {
  readonly code: GroceryAssistantErrorCode;
  readonly status?: number;

  constructor(
    message: string,
    code: GroceryAssistantErrorCode,
    status?: number
  ) {
    super(message);
    this.name = "GroceryAssistantError";
    this.code = code;
    this.status = status;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isFiniteNonNegativeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function getOptionalString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function getAvailability(value: unknown): GroceryAssistantAvailability | null {
  return value === "in_stock" || value === "out_of_stock" ? value : null;
}

function createInvalidResponseError(
  status?: number
): GroceryAssistantError {
  return new GroceryAssistantError(
    ASSISTANT_INVALID_RESPONSE_MESSAGE,
    "INVALID_RESPONSE",
    status
  );
}

/**
 * Builds the exact POST /api/ai/grocery-assistant request body expected by
 * the backend: a JSON object whose only field is the trimmed `message`.
 */
export function buildGroceryAssistantRequestBody(message: string): string {
  const trimmed = typeof message === "string" ? message.trim() : "";

  if (trimmed.length === 0) {
    throw new GroceryAssistantError(
      "Enter a message for the grocery assistant.",
      "VALIDATION"
    );
  }

  if (trimmed.length > ASSISTANT_MESSAGE_MAX_LENGTH) {
    throw new GroceryAssistantError(
      `Messages must be ${ASSISTANT_MESSAGE_MAX_LENGTH} characters or fewer.`,
      "VALIDATION"
    );
  }

  return JSON.stringify({ message: trimmed });
}

/**
 * Reads the safe `message` string from a backend error payload
 * (`{ status: "error", message: string }`). Non-string or oversized values
 * are ignored so raw upstream details are never surfaced.
 */
export function extractAssistantErrorMessage(payload: unknown): string {
  if (!isRecord(payload) || typeof payload.message !== "string") {
    return "";
  }

  return payload.message.trim().slice(0, ASSISTANT_ERROR_MESSAGE_MAX_LENGTH);
}

export function createGroceryAssistantHttpError(
  status: number,
  backendMessage?: unknown
): GroceryAssistantError {
  const safeBackendMessage =
    typeof backendMessage === "string"
      ? backendMessage.trim().slice(0, ASSISTANT_ERROR_MESSAGE_MAX_LENGTH)
      : "";

  switch (status) {
    case 400:
      return new GroceryAssistantError(
        safeBackendMessage ||
          "The assistant could not process that message. Please rephrase it and try again.",
        "VALIDATION",
        status
      );
    case 401:
      return new GroceryAssistantError(
        "Your session has expired. Please log in again to continue using the AI grocery assistant.",
        "UNAUTHORIZED",
        status
      );
    case 403:
      return new GroceryAssistantError(
        "The AI grocery assistant is only available to signed-in customer accounts.",
        "FORBIDDEN",
        status
      );
    case 404:
      return new GroceryAssistantError(
        "The AI grocery assistant is not available on this server.",
        "NOT_FOUND",
        status
      );
    case 429:
      return new GroceryAssistantError(
        safeBackendMessage ||
          "The AI grocery assistant is receiving too many requests right now. Please try again shortly.",
        "RATE_LIMITED",
        status
      );
    case 502:
      return new GroceryAssistantError(
        safeBackendMessage ||
          "The AI grocery assistant could not complete your request. Please try again.",
        "UPSTREAM",
        status
      );
    case 503:
      return new GroceryAssistantError(
        safeBackendMessage ||
          "The AI grocery assistant is temporarily unavailable. Please try again later.",
        "UNAVAILABLE",
        status
      );
    case 504:
      return new GroceryAssistantError(
        safeBackendMessage ||
          "The AI grocery assistant took too long to respond. Please try again.",
        "TIMEOUT",
        status
      );
    default:
      return new GroceryAssistantError(
        safeBackendMessage ||
          `The AI grocery assistant returned an error (${status}). Please try again.`,
        "SERVER",
        status
      );
  }
}

function normalizeAssistantProduct(
  rawProduct: unknown
): GroceryAssistantProduct | null {
  if (!isRecord(rawProduct)) {
    return null;
  }

  const availability = getAvailability(rawProduct.availability);

  if (
    !isNonEmptyString(rawProduct.id) ||
    !isNonEmptyString(rawProduct.productName) ||
    !isFiniteNonNegativeNumber(rawProduct.regularPrice) ||
    !isFiniteNonNegativeNumber(rawProduct.price) ||
    availability === null
  ) {
    return null;
  }

  const discountedPrice = isFiniteNonNegativeNumber(rawProduct.discountedPrice)
    ? rawProduct.discountedPrice
    : null;
  const categoryName = isNonEmptyString(rawProduct.categoryName)
    ? rawProduct.categoryName.trim()
    : null;

  return {
    id: rawProduct.id.trim(),
    productName: rawProduct.productName.trim(),
    description: getOptionalString(rawProduct.description),
    imageUrl: getOptionalString(rawProduct.imageUrl),
    categoryId: getOptionalString(rawProduct.categoryId),
    categoryName,
    storeId: getOptionalString(rawProduct.storeId),
    storeName: getOptionalString(rawProduct.storeName),
    regularPrice: rawProduct.regularPrice,
    discountedPrice,
    price: rawProduct.price,
    unit: getOptionalString(rawProduct.unit),
    stockQuantity: isFiniteNonNegativeNumber(rawProduct.stockQuantity)
      ? rawProduct.stockQuantity
      : 0,
    availability,
  };
}

/**
 * Validates and normalizes the exact backend success envelope:
 * `{ status: "success", data: { message, needsClarification, recommendedProducts } }`.
 */
export function parseGroceryAssistantSuccessResponse(
  payload: unknown,
  status = 200
): GroceryAssistantData {
  if (
    !isRecord(payload) ||
    payload.status !== "success" ||
    !isRecord(payload.data)
  ) {
    throw createInvalidResponseError(status);
  }

  const { message, needsClarification, recommendedProducts } = payload.data;

  if (
    !isNonEmptyString(message) ||
    message.trim().length > ASSISTANT_RESPONSE_MESSAGE_MAX_LENGTH ||
    typeof needsClarification !== "boolean" ||
    !Array.isArray(recommendedProducts)
  ) {
    throw createInvalidResponseError(status);
  }

  const products: GroceryAssistantProduct[] = [];
  const seenIds = new Set<string>();

  for (const rawProduct of recommendedProducts) {
    if (products.length >= ASSISTANT_MAX_RECOMMENDED_PRODUCTS) {
      break;
    }

    const product = normalizeAssistantProduct(rawProduct);

    if (!product || seenIds.has(product.id)) {
      continue;
    }

    seenIds.add(product.id);
    products.push(product);
  }

  return {
    message: message.trim(),
    needsClarification,
    recommendedProducts: products,
  };
}

export interface RequestGroceryAssistantOptions {
  baseUrl: string;
  fetchImpl?: typeof fetch;
}

/**
 * Client transport for POST /api/ai/grocery-assistant. Sends only the
 * authenticated session cookie (`credentials: "include"`) and the user's
 * message; no API keys or credentials are ever placed in client code.
 */
export async function requestGroceryAssistant(
  message: string,
  options: RequestGroceryAssistantOptions
): Promise<GroceryAssistantData> {
  const requestBody = buildGroceryAssistantRequestBody(message);
  const baseUrl = options.baseUrl.trim().replace(/\/+$/, "");

  if (!baseUrl) {
    throw new GroceryAssistantError(
      "The backend API URL is not configured.",
      "CONFIGURATION"
    );
  }

  const fetchImpl: typeof fetch =
    options.fetchImpl ??
    ((input, init) => globalThis.fetch(input, init));
  let response: Response;

  try {
    response = await fetchImpl(`${baseUrl}/ai/grocery-assistant`, {
      method: "POST",
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: requestBody,
    });
  } catch {
    throw new GroceryAssistantError(
      ASSISTANT_NETWORK_ERROR_MESSAGE,
      "NETWORK"
    );
  }

  if (!response.ok) {
    let errorPayload: unknown;

    try {
      errorPayload = await response.json();
    } catch {
      errorPayload = undefined;
    }

    throw createGroceryAssistantHttpError(
      response.status,
      extractAssistantErrorMessage(errorPayload)
    );
  }

  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    throw createInvalidResponseError(response.status);
  }

  return parseGroceryAssistantSuccessResponse(payload, response.status);
}
