import type {
  Category,
  Product,
  ProductListResult,
  ProductStoreSummary,
} from "@/types/catalog";

export type CatalogErrorCode =
  | "CONFIGURATION"
  | "NETWORK"
  | "NOT_FOUND"
  | "SERVER"
  | "INVALID_RESPONSE";

export class CatalogApiError extends Error {
  readonly code: CatalogErrorCode;
  readonly status?: number;

  constructor(message: string, code: CatalogErrorCode, status?: number) {
    super(message);
    this.name = "CatalogApiError";
    this.code = code;
    this.status = status;
  }
}

export interface GetProductsOptions {
  limit?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function getApiBaseUrl(): string {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "");

  if (!baseUrl) {
    throw new CatalogApiError(
      "The backend API URL is not configured.",
      "CONFIGURATION"
    );
  }

  return baseUrl;
}

async function requestCatalog(path: string): Promise<unknown> {
  const requestUrl = `${getApiBaseUrl()}${path}`;
  let response: Response;

  try {
    response = await fetch(requestUrl, {
      method: "GET",
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });
  } catch {
    throw new CatalogApiError(
      "Unable to reach the GreenBasket API. Please check your connection and try again.",
      "NETWORK"
    );
  }

  if (!response.ok) {
    let backendMessage = "";

    try {
      const errorPayload: unknown = await response.json();

      if (isRecord(errorPayload) && typeof errorPayload.message === "string") {
        backendMessage = errorPayload.message.trim();
      }
    } catch {
      // Ignore non-JSON error bodies and fall back to a status-based message.
    }

    const fallbackMessage =
      response.status === 404
        ? "The requested catalog data was not found."
        : `The server returned an error (${response.status}) while loading catalog data.`;

    throw new CatalogApiError(
      backendMessage || fallbackMessage,
      response.status === 404 ? "NOT_FOUND" : "SERVER",
      response.status
    );
  }

  try {
    return await response.json();
  } catch {
    throw new CatalogApiError(
      "The catalog API returned an invalid response.",
      "INVALID_RESPONSE",
      response.status
    );
  }
}

function normalizeCategory(rawCategory: unknown): Category | null {
  if (!isRecord(rawCategory)) {
    return null;
  }

  if (
    !isNonEmptyString(rawCategory._id) ||
    !isNonEmptyString(rawCategory.categoryName)
  ) {
    return null;
  }

  return {
    _id: rawCategory._id,
    categoryName: rawCategory.categoryName,
    description:
      typeof rawCategory.description === "string"
        ? rawCategory.description
        : "",
    imageUrl: typeof rawCategory.imageUrl === "string" ? rawCategory.imageUrl : "",
  };
}

function normalizeProductStore(rawStore: unknown): ProductStoreSummary | null {
  if (!isRecord(rawStore)) {
    return null;
  }

  if (
    !isNonEmptyString(rawStore._id) ||
    !isNonEmptyString(rawStore.storeName)
  ) {
    return null;
  }

  return {
    _id: rawStore._id,
    storeName: rawStore.storeName,
    ...(typeof rawStore.isActive === "boolean"
      ? { isActive: rawStore.isActive }
      : {}),
  };
}

function normalizeProduct(rawProduct: unknown): Product | null {
  if (!isRecord(rawProduct)) {
    return null;
  }

  if (
    !isNonEmptyString(rawProduct._id) ||
    !isNonEmptyString(rawProduct.productName) ||
    typeof rawProduct.regularPrice !== "number" ||
    !Number.isFinite(rawProduct.regularPrice)
  ) {
    return null;
  }

  const discountedPrice =
    typeof rawProduct.discountedPrice === "number" &&
    Number.isFinite(rawProduct.discountedPrice)
      ? rawProduct.discountedPrice
      : undefined;
  const stockQuantity =
    typeof rawProduct.stockQuantity === "number" &&
    Number.isFinite(rawProduct.stockQuantity)
      ? rawProduct.stockQuantity
      : 0;

  return {
    _id: rawProduct._id,
    productName: rawProduct.productName,
    description:
      typeof rawProduct.description === "string"
        ? rawProduct.description
        : "",
    imageUrl: typeof rawProduct.imageUrl === "string" ? rawProduct.imageUrl : "",
    categoryId:
      typeof rawProduct.categoryId === "string" ? rawProduct.categoryId : "",
    storeId: typeof rawProduct.storeId === "string" ? rawProduct.storeId : "",
    regularPrice: rawProduct.regularPrice,
    ...(discountedPrice !== undefined ? { discountedPrice } : {}),
    unit: typeof rawProduct.unit === "string" ? rawProduct.unit : "",
    stockQuantity,
    store: normalizeProductStore(rawProduct.store),
  };
}

export async function getCategories(): Promise<Category[]> {
  const payload = await requestCatalog("/categories");

  if (!isRecord(payload) || !Array.isArray(payload.data)) {
    throw new CatalogApiError(
      "The categories API returned an unexpected response format.",
      "INVALID_RESPONSE"
    );
  }

  return payload.data
    .map(normalizeCategory)
    .filter((category): category is Category => category !== null);
}

export async function getProducts(
  options: GetProductsOptions = {}
): Promise<ProductListResult> {
  const searchParams = new URLSearchParams();

  if (options.limit !== undefined) {
    searchParams.set("limit", String(options.limit));
  }

  const queryString = searchParams.toString();
  const payload = await requestCatalog(
    `/products${queryString ? `?${queryString}` : ""}`
  );

  if (!isRecord(payload) || !Array.isArray(payload.data)) {
    throw new CatalogApiError(
      "The products API returned an unexpected response format.",
      "INVALID_RESPONSE"
    );
  }

  const products = payload.data
    .map(normalizeProduct)
    .filter((product): product is Product => product !== null);
  const pagination = isRecord(payload.pagination) ? payload.pagination : null;

  return {
    products,
    pagination: {
      total:
        typeof pagination?.total === "number"
          ? pagination.total
          : products.length,
      page: typeof pagination?.page === "number" ? pagination.page : 1,
      limit:
        typeof pagination?.limit === "number"
          ? pagination.limit
          : products.length,
      totalPages:
        typeof pagination?.totalPages === "number"
          ? pagination.totalPages
          : products.length > 0
            ? 1
            : 0,
    },
  };
}
