import type {
  Cart,
  CartItem,
  Category,
  CreateCategoryInput,
  CreateOrderInput,
  CreateProductInput,
  CreateStoreInput,
  Order,
  OrderListResult,
  OrderStatus,
  PaymentInitData,
  PaymentMethod,
  PaymentStatus,
  Product,
  ProductAvailability,
  ProductListResult,
  ProductSort,
  ProductStoreSummary,
  Store,
  StoreManagerProfile,
  Transaction,
  TransactionListResult,
  UpdateCategoryInput,
} from "@/types/catalog";
import {
  buildPaymentInitRequestBody,
  parsePaymentInitData,
} from "@/lib/payments";

export type CatalogErrorCode =
  | "CONFIGURATION"
  | "NETWORK"
  | "NOT_FOUND"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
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
  page?: number;
  limit?: number;
  categoryId?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  availability?: ProductAvailability;
  sort?: ProductSort;
}

export interface GetAllProductsOptions {
  limit?: number;
  categoryId?: string;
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

async function requestCatalog<T>(
  path: string,
  init: RequestInit,
  networkMessage: string,
  parseResponse: (payload: unknown, status: number) => T,
  fallbackMessage?: string,
  options?: { sameOrigin?: boolean }
): Promise<T> {
  // Same-origin requests go to the Next.js proxy under /api (used by the
  // authenticated cart, customer order, payment-init, and admin
  // store/store-manager/transaction endpoints) so the browser sends the
  // frontend-hosted Better Auth session cookie; the proxy forwards it to
  // the backend server-side.
  const requestUrl = options?.sameOrigin
    ? `/api${path}`
    : `${getApiBaseUrl()}${path}`;
  let response: Response;

  try {
    response = await fetch(requestUrl, {
      ...init,
      credentials: "include",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        ...init.headers,
      },
    });
  } catch {
    throw new CatalogApiError(networkMessage, "NETWORK");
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

    const code: CatalogErrorCode =
      response.status === 401
        ? "UNAUTHORIZED"
        : response.status === 403
          ? "FORBIDDEN"
          : response.status === 404
            ? "NOT_FOUND"
            : "SERVER";
    const resolvedFallbackMessage =
      fallbackMessage ??
      (response.status === 401
        ? "Your session has expired. Please log in again."
        : response.status === 403
          ? "You do not have permission to perform this action."
          : response.status === 404
            ? "The requested catalog data was not found."
            : `The server returned an error (${response.status}) while loading catalog data.`);

    throw new CatalogApiError(
      backendMessage || resolvedFallbackMessage,
      code,
      response.status
    );
  }

  let payload: unknown;

  try {
    payload = await response.json();
  } catch {
    throw new CatalogApiError(
      "The catalog API returned an invalid response.",
      "INVALID_RESPONSE",
      response.status
    );
  }

  return parseResponse(payload, response.status);
}

async function requestCatalogData(path: string): Promise<unknown> {
  return requestCatalog(
    path,
    { method: "GET" },
    "Unable to reach the GreenBasket API. Please check your connection and try again.",
    (payload) => payload
  );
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
    ...(typeof rawStore.description === "string" &&
    rawStore.description.trim().length > 0
      ? { description: rawStore.description }
      : {}),
    ...(typeof rawStore.address === "string" &&
    rawStore.address.trim().length > 0
      ? { address: rawStore.address }
      : {}),
    ...(typeof rawStore.contactNumber === "string" &&
    rawStore.contactNumber.trim().length > 0
      ? { contactNumber: rawStore.contactNumber }
      : {}),
    ...(typeof rawStore.email === "string" && rawStore.email.trim().length > 0
      ? { email: rawStore.email }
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
    ...(typeof rawProduct.storeManagerId === "string"
      ? { storeManagerId: rawProduct.storeManagerId }
      : {}),
    regularPrice: rawProduct.regularPrice,
    ...(discountedPrice !== undefined ? { discountedPrice } : {}),
    unit: typeof rawProduct.unit === "string" ? rawProduct.unit : "",
    stockQuantity,
    store: normalizeProductStore(rawProduct.store),
    category: normalizeCategory(rawProduct.category),
  };
}

export async function getCategories(): Promise<Category[]> {
  const payload = await requestCatalogData("/categories");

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

const inFlightProductListRequests = new Map<
  string,
  Promise<ProductListResult>
>();

export function getProducts(
  options: GetProductsOptions = {}
): Promise<ProductListResult> {
  const searchParams = new URLSearchParams();

  if (options.page !== undefined) {
    searchParams.set("page", String(options.page));
  }

  if (options.limit !== undefined) {
    searchParams.set("limit", String(options.limit));
  }

  const categoryId = options.categoryId?.trim();

  if (categoryId) {
    searchParams.set("categoryId", categoryId);
  }

  const search = options.search?.trim();

  if (search) {
    searchParams.set("search", search);
  }

  if (
    options.minPrice !== undefined &&
    Number.isFinite(options.minPrice) &&
    options.minPrice >= 0
  ) {
    searchParams.set("minPrice", String(options.minPrice));
  }

  if (
    options.maxPrice !== undefined &&
    Number.isFinite(options.maxPrice) &&
    options.maxPrice >= 0
  ) {
    searchParams.set("maxPrice", String(options.maxPrice));
  }

  if (options.availability) {
    searchParams.set("availability", options.availability);
  }

  if (options.sort) {
    searchParams.set("sort", options.sort);
  }

  const queryString = searchParams.toString();
  const path = `/products${queryString ? `?${queryString}` : ""}`;
  const existingRequest = inFlightProductListRequests.get(path);

  if (existingRequest) {
    return existingRequest;
  }

  const request = (async () => {
    const payload = await requestCatalogData(path);

    if (!isRecord(payload) || !Array.isArray(payload.data)) {
      throw new CatalogApiError(
        "The products API returned an unexpected response format.",
        "INVALID_RESPONSE"
      );
    }

    const products = payload.data
      .map(normalizeProduct)
      .filter((product): product is Product => product !== null);
    const pagination = isRecord(payload.pagination)
      ? payload.pagination
      : null;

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
  })().finally(() => {
    inFlightProductListRequests.delete(path);
  });

  inFlightProductListRequests.set(path, request);

  return request;
}

/**
 * Fetches every product by walking the supported server-side
 * pagination (page/limit, limit max 100) until pagination.totalPages
 * is exhausted, so callers never silently see only the first page.
 */
export async function getAllProducts(
  options: number | GetAllProductsOptions = {}
): Promise<Product[]> {
  const resolvedOptions =
    typeof options === "number" ? { limit: options } : options;
  const pageSize = Math.min(Math.max(resolvedOptions.limit ?? 100, 1), 100);
  const categoryId = resolvedOptions.categoryId?.trim() || undefined;
  const firstPage = await getProducts({
    page: 1,
    limit: pageSize,
    categoryId,
  });
  const allProducts = [...firstPage.products];
  const totalPages = firstPage.pagination.totalPages;

  for (let page = 2; page <= totalPages; page += 1) {
    const nextPage = await getProducts({ page, limit: pageSize, categoryId });

    if (nextPage.products.length === 0) {
      break;
    }

    allProducts.push(...nextPage.products);
  }

  return allProducts;
}

/**
 * Creates a product via POST /api/products. Requires an authenticated
 * ADMIN or STORE_MANAGER session (credentials are sent with the
 * request). No storeId is sent: the backend resolves the Store
 * Manager's assigned store from the session.
 */
function parseProductResponse(payload: unknown, status: number): Product {
  if (!isRecord(payload) || !isRecord(payload.data)) {
    throw new CatalogApiError(
      "The product API returned an unexpected response format.",
      "INVALID_RESPONSE",
      status
    );
  }

  const product = normalizeProduct(payload.data);

  if (!product) {
    throw new CatalogApiError(
      "The product API returned an unexpected response format.",
      "INVALID_RESPONSE",
      status
    );
  }

  return product;
}
export async function createProduct(
  input: CreateProductInput
): Promise<Product> {
  const body: Record<string, unknown> = {
    productName: input.productName,
    description: input.description,
    imageUrl: input.imageUrl,
    categoryId: input.categoryId,
    regularPrice: input.regularPrice,
    unit: input.unit,
    stockQuantity: input.stockQuantity,
  };

  if (input.discountedPrice !== undefined) {
    body.discountedPrice = input.discountedPrice;
  }

  return requestCatalog<Product>(
    "/products",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
    "Unable to reach the GreenBasket API. Please check your connection and try again.",
    parseProductResponse,
    undefined,
    { sameOrigin: true }
  );
}

function parseCategoryResponse(payload: unknown, status: number): Category {
  if (!isRecord(payload) || !isRecord(payload.data)) {
    throw new CatalogApiError(
      "The categories API returned an unexpected response format.",
      "INVALID_RESPONSE",
      status
    );
  }

  const category = normalizeCategory(payload.data);

  if (!category) {
    throw new CatalogApiError(
      "The categories API returned an unexpected response format.",
      "INVALID_RESPONSE",
      status
    );
  }

  return category;
}

const CATEGORY_NETWORK_MESSAGE =
  "Unable to reach the GreenBasket API. Please check your connection and try again.";

const PRODUCT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

/**
 * Fetches one product's complete details via GET /api/products/:id.
 * The backend returns the product with populated category and store
 * documents, and responds 404 ("Product not found.") when the product
 * is missing or its store is inactive. Malformed IDs are reported as
 * NOT_FOUND without calling the API.
 */
export async function getProductById(productId: string): Promise<Product> {
  const normalizedId = productId.trim();

  if (!PRODUCT_ID_PATTERN.test(normalizedId)) {
    throw new CatalogApiError("Product not found.", "NOT_FOUND", 404);
  }

  return requestCatalog<Product>(
    `/products/${normalizedId}`,
    { method: "GET" },
    CATEGORY_NETWORK_MESSAGE,
    parseProductResponse,
    "Failed to load product details. Please try again."
  );
}

/**
 * Creates a category via POST /api/categories. Requires an
 * authenticated ADMIN session (credentials are sent with the request).
 */
export async function createCategory(
  input: CreateCategoryInput
): Promise<Category> {
  return requestCatalog<Category>(
    "/categories",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    },
    CATEGORY_NETWORK_MESSAGE,
    parseCategoryResponse,
    "Failed to create the category. Please try again.",
    { sameOrigin: true }
  );
}

/**
 * Updates a category via PATCH /api/categories/:id. Requires an
 * authenticated ADMIN session (credentials are sent with the request).
 */
export async function updateCategory(
  categoryId: string,
  input: UpdateCategoryInput
): Promise<Category> {
  return requestCatalog<Category>(
    `/categories/${encodeURIComponent(categoryId)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    },
    CATEGORY_NETWORK_MESSAGE,
    parseCategoryResponse,
    "Failed to update the category. Please try again.",
    { sameOrigin: true }
  );
}

/**
 * Deletes a category via DELETE /api/categories/:id. Requires an
 * authenticated ADMIN session (credentials are sent with the request).
 * The backend rejects deletion with 409 when products reference the
 * category.
 */
export async function deleteCategory(categoryId: string): Promise<void> {
  await requestCatalog<void>(
    `/categories/${encodeURIComponent(categoryId)}`,
    { method: "DELETE" },
    CATEGORY_NETWORK_MESSAGE,
    (payload, status) => {
      if (!isRecord(payload) || payload.status !== "success") {
        throw new CatalogApiError(
          "The categories API returned an unexpected response format.",
          "INVALID_RESPONSE",
          status
        );
      }
    },
    "Failed to delete the category. Please try again.",
    { sameOrigin: true }
  );
}

function normalizeStoreManagerProfile(
  rawManager: unknown
): StoreManagerProfile | null {
  if (!isRecord(rawManager)) {
    return null;
  }

  if (
    !isNonEmptyString(rawManager._id) ||
    !isNonEmptyString(rawManager.name) ||
    !isNonEmptyString(rawManager.email)
  ) {
    return null;
  }

  return {
    _id: rawManager._id,
    name: rawManager.name,
    email: rawManager.email,
    image:
      typeof rawManager.image === "string" && rawManager.image.length > 0
        ? rawManager.image
        : null,
    isActive: rawManager.isActive !== false,
  };
}

function normalizeStore(rawStore: unknown): Store | null {
  if (!isRecord(rawStore)) {
    return null;
  }

  if (
    !isNonEmptyString(rawStore._id) ||
    !isNonEmptyString(rawStore.storeName) ||
    !isNonEmptyString(rawStore.storeManagerId)
  ) {
    return null;
  }

  return {
    _id: rawStore._id,
    storeName: rawStore.storeName,
    description:
      typeof rawStore.description === "string" ? rawStore.description : "",
    address: typeof rawStore.address === "string" ? rawStore.address : "",
    contactNumber:
      typeof rawStore.contactNumber === "string"
        ? rawStore.contactNumber
        : "",
    email:
      typeof rawStore.email === "string" && rawStore.email.length > 0
        ? rawStore.email
        : null,
    storeManagerId: rawStore.storeManagerId,
    storeManager: normalizeStoreManagerProfile(rawStore.storeManager),
    isActive: rawStore.isActive === true,
  };
}

function parseStoreListResponse(
  payload: unknown,
  status: number
): Store[] {
  if (!isRecord(payload) || !Array.isArray(payload.data)) {
    throw new CatalogApiError(
      "The stores API returned an unexpected response format.",
      "INVALID_RESPONSE",
      status
    );
  }

  return payload.data
    .map(normalizeStore)
    .filter((store): store is Store => store !== null);
}

function parseStoreResponse(payload: unknown, status: number): Store {
  if (!isRecord(payload) || !isRecord(payload.data)) {
    throw new CatalogApiError(
      "The stores API returned an unexpected response format.",
      "INVALID_RESPONSE",
      status
    );
  }

  const store = normalizeStore(payload.data);

  if (!store) {
    throw new CatalogApiError(
      "The stores API returned an unexpected response format.",
      "INVALID_RESPONSE",
      status
    );
  }

  return store;
}

/**
 * Lists stores via GET /api/stores. Requires an authenticated ADMIN
 * session (credentials are sent with the request).
 */
export async function getStores(): Promise<Store[]> {
  return requestCatalog<Store[]>(
    "/stores?page=1&limit=100",
    { method: "GET" },
    CATEGORY_NETWORK_MESSAGE,
    parseStoreListResponse,
    "Failed to load stores. Please try again.",
    { sameOrigin: true }
  );
}

/**
 * Lists registered STORE_MANAGER accounts via
 * GET /api/admin/store-managers. Requires an authenticated ADMIN
 * session (credentials are sent with the request).
 */
export async function getStoreManagers(): Promise<StoreManagerProfile[]> {
  return requestCatalog<StoreManagerProfile[]>(
    "/admin/store-managers?page=1&limit=100",
    { method: "GET" },
    CATEGORY_NETWORK_MESSAGE,
    (payload, status) => {
      if (!isRecord(payload) || !Array.isArray(payload.data)) {
        throw new CatalogApiError(
          "The store managers API returned an unexpected response format.",
          "INVALID_RESPONSE",
          status
        );
      }

      return payload.data
        .map(normalizeStoreManagerProfile)
        .filter((manager): manager is StoreManagerProfile => manager !== null);
    },
    "Failed to load store managers. Please try again.",
    { sameOrigin: true }
  );
}

/**
 * Creates a store via POST /api/stores, including the initial Store
 * Manager assignment. Requires an authenticated ADMIN session.
 */
export async function createStore(input: CreateStoreInput): Promise<Store> {
  const body: Record<string, unknown> = {
    storeName: input.storeName,
    description: input.description,
    address: input.address,
    contactNumber: input.contactNumber,
    storeManagerId: input.storeManagerId,
  };

  if (input.email) {
    body.email = input.email;
  }

  return requestCatalog<Store>(
    "/stores",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
    CATEGORY_NETWORK_MESSAGE,
    parseStoreResponse,
    "Failed to create the store. Please try again.",
    { sameOrigin: true }
  );
}

/**
 * Assigns (or reassigns) a Store Manager via
 * PATCH /api/stores/:id with { storeManagerId }. Requires an
 * authenticated ADMIN session. The backend validates that the user is
 * an active STORE_MANAGER and re-points the store's products to the
 * new manager on reassignment.
 */
export async function assignStoreManager(
  storeId: string,
  storeManagerId: string
): Promise<Store> {
  return requestCatalog<Store>(
    `/stores/${encodeURIComponent(storeId)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ storeManagerId }),
    },
    CATEGORY_NETWORK_MESSAGE,
    parseStoreResponse,
    "Failed to assign the store manager. Please try again.",
    { sameOrigin: true }
  );
}

/**
 * Updates a product via PATCH /api/products/:id. Requires an
 * authenticated ADMIN or STORE_MANAGER session (credentials are sent
 * with the request). The backend enforces that a Store Manager can
 * only update products belonging to their assigned store. No storeId
 * is sent.
 */
export async function updateProduct(
  productId: string,
  input: Partial<CreateProductInput>
): Promise<Product> {
  const body: Record<string, unknown> = { ...input };

  if (body.discountedPrice === undefined) {
    delete body.discountedPrice;
  }

  return requestCatalog<Product>(
    `/products/${encodeURIComponent(productId)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    },
    CATEGORY_NETWORK_MESSAGE,
    parseProductResponse,
    "Failed to update the product. Please try again.",
    { sameOrigin: true }
  );
}

/**
 * Deletes a product via DELETE /api/products/:id. Requires an
 * authenticated ADMIN or STORE_MANAGER session (credentials are sent
 * with the request). The backend enforces that a Store Manager can
 * only delete products belonging to their assigned store.
 */
export async function deleteProduct(productId: string): Promise<void> {
  await requestCatalog<void>(
    `/products/${encodeURIComponent(productId)}`,
    { method: "DELETE" },
    CATEGORY_NETWORK_MESSAGE,
    (payload, status) => {
      if (!isRecord(payload) || payload.status !== "success") {
        throw new CatalogApiError(
          "The product API returned an unexpected response format.",
          "INVALID_RESPONSE",
          status
        );
      }
    },
    "Failed to delete the product. Please try again.",
    { sameOrigin: true }
  );
}

function parseStoreManagerResponse(
  payload: unknown,
  status: number
): StoreManagerProfile {
  if (!isRecord(payload) || !isRecord(payload.data)) {
    throw new CatalogApiError(
      "The store managers API returned an unexpected response format.",
      "INVALID_RESPONSE",
      status
    );
  }

  const manager = normalizeStoreManagerProfile(payload.data);

  if (!manager) {
    throw new CatalogApiError(
      "The store managers API returned an unexpected response format.",
      "INVALID_RESPONSE",
      status
    );
  }

  return manager;
}

async function setStoreManagerActive(
  storeManagerId: string,
  isActive: boolean
): Promise<StoreManagerProfile> {
  const action = isActive ? "activate" : "deactivate";

  return requestCatalog<StoreManagerProfile>(
    `/admin/store-managers/${encodeURIComponent(storeManagerId)}/${action}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    },
    CATEGORY_NETWORK_MESSAGE,
    parseStoreManagerResponse,
    isActive
      ? "Failed to activate the store manager account. Please try again."
      : "Failed to deactivate the store manager account. Please try again.",
    { sameOrigin: true }
  );
}

/**
 * Activates a Store Manager account via
 * PATCH /api/admin/store-managers/:id/activate with an empty body.
 * Requires an authenticated ADMIN session.
 */
export async function activateStoreManager(
  storeManagerId: string
): Promise<StoreManagerProfile> {
  return setStoreManagerActive(storeManagerId, true);
}

/**
 * Deactivates a Store Manager account via
 * PATCH /api/admin/store-managers/:id/deactivate with an empty body.
 * Requires an authenticated ADMIN session. The backend also revokes
 * the manager's existing sessions.
 */
export async function deactivateStoreManager(
  storeManagerId: string
): Promise<StoreManagerProfile> {
  return setStoreManagerActive(storeManagerId, false);
}

const ORDER_STATUSES: readonly OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

const PAYMENT_METHODS: readonly PaymentMethod[] = [
  "CASH_ON_DELIVERY",
  "ONLINE_PAYMENT",
];

const PAYMENT_STATUSES: readonly PaymentStatus[] = [
  "PENDING",
  "PAID",
  "FAILED",
  "REFUNDED",
];

function normalizeOrderItem(rawItem: unknown) {
  if (!isRecord(rawItem)) {
    return null;
  }

  if (
    !isNonEmptyString(rawItem.productId) ||
    !isNonEmptyString(rawItem.name) ||
    typeof rawItem.price !== "number" ||
    !Number.isFinite(rawItem.price) ||
    typeof rawItem.quantity !== "number" ||
    !Number.isFinite(rawItem.quantity)
  ) {
    return null;
  }

  return {
    productId: rawItem.productId,
    name: rawItem.name,
    imageUrl: typeof rawItem.imageUrl === "string" ? rawItem.imageUrl : "",
    price: rawItem.price,
    unit: typeof rawItem.unit === "string" ? rawItem.unit : "",
    quantity: rawItem.quantity,
  };
}

function normalizeOrder(rawOrder: unknown): Order | null {
  if (!isRecord(rawOrder)) {
    return null;
  }

  if (
    !isNonEmptyString(rawOrder._id) ||
    !isNonEmptyString(rawOrder.orderNumber) ||
    !Array.isArray(rawOrder.items) ||
    typeof rawOrder.totalPayable !== "number" ||
    !Number.isFinite(rawOrder.totalPayable) ||
    !isRecord(rawOrder.deliveryInfo) ||
    !isNonEmptyString(rawOrder.deliveryInfo.customerName)
  ) {
    return null;
  }

  const items = rawOrder.items
    .map(normalizeOrderItem)
    .filter((item) => item !== null);
  const orderStatus = ORDER_STATUSES.includes(
    rawOrder.orderStatus as OrderStatus
  )
    ? (rawOrder.orderStatus as OrderStatus)
    : "PENDING";
  const paymentMethod =
    rawOrder.paymentMethod === "ONLINE_PAYMENT"
      ? "ONLINE_PAYMENT"
      : "CASH_ON_DELIVERY";
  const paymentStatus =
    rawOrder.paymentStatus === "PAID" ||
    rawOrder.paymentStatus === "FAILED" ||
    rawOrder.paymentStatus === "REFUNDED"
      ? rawOrder.paymentStatus
      : "PENDING";

  return {
    _id: rawOrder._id,
    orderNumber: rawOrder.orderNumber,
    customerId:
      typeof rawOrder.customerId === "string" ? rawOrder.customerId : "",
    storeId: typeof rawOrder.storeId === "string" ? rawOrder.storeId : "",
    storeManagerId:
      typeof rawOrder.storeManagerId === "string"
        ? rawOrder.storeManagerId
        : "",
    items,
    subtotal:
      typeof rawOrder.subtotal === "number" && Number.isFinite(rawOrder.subtotal)
        ? rawOrder.subtotal
        : 0,
    discount:
      typeof rawOrder.discount === "number" && Number.isFinite(rawOrder.discount)
        ? rawOrder.discount
        : 0,
    deliveryCharge:
      typeof rawOrder.deliveryCharge === "number" &&
      Number.isFinite(rawOrder.deliveryCharge)
        ? rawOrder.deliveryCharge
        : 0,
    totalPayable: rawOrder.totalPayable,
    deliveryInfo: {
      customerName: rawOrder.deliveryInfo.customerName,
      contactNumber:
        typeof rawOrder.deliveryInfo.contactNumber === "string"
          ? rawOrder.deliveryInfo.contactNumber
          : "",
      address:
        typeof rawOrder.deliveryInfo.address === "string"
          ? rawOrder.deliveryInfo.address
          : "",
    },
    paymentMethod,
    paymentStatus,
    orderStatus,
    createdAt:
      typeof rawOrder.createdAt === "string" ? rawOrder.createdAt : "",
    updatedAt:
      typeof rawOrder.updatedAt === "string" ? rawOrder.updatedAt : "",
  };
}

function parseOrderResponse(payload: unknown, status: number): Order {
  if (!isRecord(payload) || !isRecord(payload.data)) {
    throw new CatalogApiError(
      "The orders API returned an unexpected response format.",
      "INVALID_RESPONSE",
      status
    );
  }

  const order = normalizeOrder(payload.data);

  if (!order) {
    throw new CatalogApiError(
      "The orders API returned an unexpected response format.",
      "INVALID_RESPONSE",
      status
    );
  }

  return order;
}

function parseOrderListResponse(
  payload: unknown,
  status: number,
  page: number,
  limit: number
): OrderListResult {
  if (!isRecord(payload) || !Array.isArray(payload.data)) {
    throw new CatalogApiError(
      "The orders API returned an unexpected response format.",
      "INVALID_RESPONSE",
      status
    );
  }

  const orders = payload.data
    .map(normalizeOrder)
    .filter((order): order is Order => order !== null);
  const pagination = isRecord(payload.pagination) ? payload.pagination : null;

  return {
    orders,
    pagination: {
      total:
        typeof pagination?.total === "number" ? pagination.total : orders.length,
      page: typeof pagination?.page === "number" ? pagination.page : page,
      limit: typeof pagination?.limit === "number" ? pagination.limit : limit,
      totalPages:
        typeof pagination?.totalPages === "number"
          ? pagination.totalPages
          : orders.length > 0
            ? 1
            : 0,
    },
  };
}

/**
 * Lists the signed-in customer's orders via GET /api/orders. Requires an
 * authenticated NORMAL_USER session (credentials are sent with the
 * request); the backend scopes results to the session customer.
 */
export async function getCustomerOrders(
  page = 1,
  limit = 10
): Promise<OrderListResult> {
  const searchParams = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  return requestCatalog<OrderListResult>(
    `/orders?${searchParams.toString()}`,
    { method: "GET" },
    CATEGORY_NETWORK_MESSAGE,
    (payload, status) => parseOrderListResponse(payload, status, page, limit),
    "Failed to load your orders. Please try again.",
    { sameOrigin: true }
  );
}

/**
 * Fetches one of the signed-in customer's orders via GET /api/orders/:id.
 * Requires an authenticated NORMAL_USER session; the backend enforces
 * customer ownership.
 */
export async function getCustomerOrder(orderId: string): Promise<Order> {
  return requestCatalog<Order>(
    `/orders/${encodeURIComponent(orderId)}`,
    { method: "GET" },
    CATEGORY_NETWORK_MESSAGE,
    parseOrderResponse,
    "Failed to load the order details. Please try again.",
    { sameOrigin: true }
  );
}

/**
 * Places the signed-in customer's order via POST /api/orders using the
 * backend-supported deliveryInfo and paymentMethod fields. Requires an
 * authenticated NORMAL_USER session; the backend builds the order from the
 * session customer's cart, calculates all totals server-side, sets payment
 * status to PENDING, and clears the cart on success.
 */
export async function createCustomerOrder(
  input: CreateOrderInput
): Promise<Order> {
  return requestCatalog<Order>(
    "/orders",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        deliveryInfo: {
          customerName: input.deliveryInfo.customerName,
          contactNumber: input.deliveryInfo.contactNumber,
          address: input.deliveryInfo.address,
        },
        paymentMethod: input.paymentMethod,
      }),
    },
    CATEGORY_NETWORK_MESSAGE,
    parseOrderResponse,
    "Failed to place your order. Please try again.",
    { sameOrigin: true }
  );
}

/**
 * Initializes an online payment session for one of the signed-in customer's
 * PENDING ONLINE_PAYMENT orders via POST /api/payments/init. Only `{ orderId }`
 * is sent; SSLCommerz credentials, amount, currency, customer identity, and
 * payment status are owned by the backend. The response is validated before
 * returning, including rejecting any non-HTTPS or non-SSLCommerz gateway URL.
 */
export async function initializeCustomerPayment(
  orderId: string
): Promise<PaymentInitData> {
  const normalizedOrderId = orderId.trim();

  if (!/^[0-9a-fA-F]{24}$/.test(normalizedOrderId)) {
    throw new CatalogApiError(
      "The order reference is invalid. Please try checkout again.",
      "INVALID_RESPONSE"
    );
  }

  return requestCatalog<PaymentInitData>(
    "/payments/init",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: buildPaymentInitRequestBody(normalizedOrderId),
    },
    CATEGORY_NETWORK_MESSAGE,
    (payload, status) => {
      const parsed = parsePaymentInitData(payload, normalizedOrderId);

      if (!parsed.ok) {
        const message =
          parsed.reason === "UNSAFE_GATEWAY_URL"
            ? "The payment gateway returned an unsafe redirect URL. Redirect was blocked."
            : parsed.reason === "ORDER_MISMATCH"
              ? "The payment API returned a mismatched order reference."
              : "The payment API returned an unexpected response format.";

        throw new CatalogApiError(message, "INVALID_RESPONSE", status);
      }

      return parsed.data;
    },
    "Failed to initialize online payment. Please try again.",
    { sameOrigin: true }
  );
}

/**
 * Cancels an eligible customer order via PATCH /api/orders/:id/cancel with
 * an empty body. Requires an authenticated NORMAL_USER session; the backend
 * enforces customer ownership and allowed status transitions.
 */
export async function cancelCustomerOrder(orderId: string): Promise<Order> {
  return requestCatalog<Order>(
    `/orders/${encodeURIComponent(orderId)}/cancel`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    },
    CATEGORY_NETWORK_MESSAGE,
    parseOrderResponse,
    "Failed to cancel the order. Please try again.",
    { sameOrigin: true }
  );
}

/**
 * Lists the signed-in Store Manager's assigned-store orders via
 * GET /api/store-manager/orders. Requires an authenticated
 * STORE_MANAGER session (credentials are sent with the request); the
 * backend resolves the assigned store from the session — no storeId
 * is sent.
 */
export async function getStoreManagerOrders(
  page = 1,
  limit = 10
): Promise<OrderListResult> {
  const searchParams = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  return requestCatalog<OrderListResult>(
    `/store-manager/orders?${searchParams.toString()}`,
    { method: "GET" },
    CATEGORY_NETWORK_MESSAGE,
    (payload, status) => parseOrderListResponse(payload, status, page, limit),
    "Failed to load orders. Please try again.",
    { sameOrigin: true }
  );
}

/**
 * Fetches one assigned-store order via
 * GET /api/store-manager/orders/:id. Requires an authenticated
 * STORE_MANAGER session.
 */
export async function getStoreManagerOrder(
  orderId: string
): Promise<Order> {
  return requestCatalog<Order>(
    `/store-manager/orders/${encodeURIComponent(orderId)}`,
    { method: "GET" },
    CATEGORY_NETWORK_MESSAGE,
    parseOrderResponse,
    "Failed to load the order. Please try again.",
    { sameOrigin: true }
  );
}

/**
 * Updates an order's status via
 * PATCH /api/store-manager/orders/:id/status with { orderStatus }.
 * Requires an authenticated STORE_MANAGER session; the backend
 * enforces assigned-store ownership and allowed transitions, and
 * owns payment-status/stock side-effects.
 */
export async function updateStoreManagerOrderStatus(
  orderId: string,
  orderStatus: OrderStatus
): Promise<Order> {
  return requestCatalog<Order>(
    `/store-manager/orders/${encodeURIComponent(orderId)}/status`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ orderStatus }),
    },
    CATEGORY_NETWORK_MESSAGE,
    parseOrderResponse,
    "Failed to update the order status. Please try again.",
    { sameOrigin: true }
  );
}

function normalizeTransaction(rawTransaction: unknown): Transaction | null {
  if (!isRecord(rawTransaction)) {
    return null;
  }

  const paymentMethod = rawTransaction.paymentMethod;
  const paymentStatus = rawTransaction.paymentStatus;

  if (
    !isNonEmptyString(rawTransaction._id) ||
    !isNonEmptyString(rawTransaction.transactionId) ||
    !isNonEmptyString(rawTransaction.orderId) ||
    !isNonEmptyString(rawTransaction.customerId) ||
    typeof rawTransaction.amount !== "number" ||
    !Number.isFinite(rawTransaction.amount) ||
    !PAYMENT_METHODS.includes(paymentMethod as PaymentMethod) ||
    !PAYMENT_STATUSES.includes(paymentStatus as PaymentStatus) ||
    !isNonEmptyString(rawTransaction.transactionTime)
  ) {
    return null;
  }

  if (
    (rawTransaction.orderNumber !== null &&
      rawTransaction.orderNumber !== undefined &&
      typeof rawTransaction.orderNumber !== "string") ||
    (rawTransaction.customerName !== null &&
      rawTransaction.customerName !== undefined &&
      typeof rawTransaction.customerName !== "string") ||
    (rawTransaction.customerEmail !== null &&
      rawTransaction.customerEmail !== undefined &&
      typeof rawTransaction.customerEmail !== "string")
  ) {
    return null;
  }

  return {
    _id: rawTransaction._id,
    transactionId: rawTransaction.transactionId,
    orderId: rawTransaction.orderId,
    orderNumber:
      typeof rawTransaction.orderNumber === "string"
        ? rawTransaction.orderNumber
        : null,
    customerId: rawTransaction.customerId,
    customerName:
      typeof rawTransaction.customerName === "string"
        ? rawTransaction.customerName
        : null,
    customerEmail:
      typeof rawTransaction.customerEmail === "string"
        ? rawTransaction.customerEmail
        : null,
    amount: rawTransaction.amount,
    paymentMethod: paymentMethod as PaymentMethod,
    paymentStatus: paymentStatus as PaymentStatus,
    transactionTime: rawTransaction.transactionTime,
    createdAt:
      typeof rawTransaction.createdAt === "string"
        ? rawTransaction.createdAt
        : "",
    updatedAt:
      typeof rawTransaction.updatedAt === "string"
        ? rawTransaction.updatedAt
        : "",
  };
}

function parseTransactionResponse(
  payload: unknown,
  status: number
): Transaction {
  if (!isRecord(payload) || !isRecord(payload.data)) {
    throw new CatalogApiError(
      "The transactions API returned an unexpected response format.",
      "INVALID_RESPONSE",
      status
    );
  }

  const transaction = normalizeTransaction(payload.data);

  if (!transaction) {
    throw new CatalogApiError(
      "The transactions API returned an unexpected response format.",
      "INVALID_RESPONSE",
      status
    );
  }

  return transaction;
}

function parseTransactionListResponse(
  payload: unknown,
  status: number,
  page: number,
  limit: number
): TransactionListResult {
  if (!isRecord(payload) || !Array.isArray(payload.data)) {
    throw new CatalogApiError(
      "The transactions API returned an unexpected response format.",
      "INVALID_RESPONSE",
      status
    );
  }

  const transactions: Transaction[] = [];

  for (const rawTransaction of payload.data) {
    const transaction = normalizeTransaction(rawTransaction);

    if (!transaction) {
      throw new CatalogApiError(
        "The transactions API returned an unexpected response format.",
        "INVALID_RESPONSE",
        status
      );
    }

    transactions.push(transaction);
  }

  const pagination = isRecord(payload.pagination) ? payload.pagination : null;

  return {
    transactions,
    pagination: {
      total:
        typeof pagination?.total === "number" &&
        Number.isFinite(pagination.total)
          ? pagination.total
          : transactions.length,
      page:
        typeof pagination?.page === "number" && Number.isFinite(pagination.page)
          ? pagination.page
          : page,
      limit:
        typeof pagination?.limit === "number" &&
        Number.isFinite(pagination.limit)
          ? pagination.limit
          : limit,
      totalPages:
        typeof pagination?.totalPages === "number" &&
        Number.isFinite(pagination.totalPages)
          ? pagination.totalPages
          : transactions.length > 0
            ? 1
            : 0,
    },
  };
}

/**
 * Lists all payment transactions via GET /api/admin/transactions. Requires
 * an authenticated ADMIN session. Supports backend pagination and optional
 * paymentStatus filtering (PENDING, PAID, FAILED, REFUNDED).
 */
export async function getAdminTransactions(
  page = 1,
  limit = 10,
  paymentStatus?: PaymentStatus
): Promise<TransactionListResult> {
  const searchParams = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  if (paymentStatus) {
    searchParams.set("paymentStatus", paymentStatus);
  }

  return requestCatalog<TransactionListResult>(
    `/admin/transactions?${searchParams.toString()}`,
    { method: "GET" },
    CATEGORY_NETWORK_MESSAGE,
    (payload, status) =>
      parseTransactionListResponse(payload, status, page, limit),
    "Failed to load transactions. Please try again.",
    { sameOrigin: true }
  );
}

/**
 * Fetches one payment transaction via
 * GET /api/admin/transactions/:transactionId. Requires an authenticated
 * ADMIN session. Transaction data is read-only.
 */
export async function getAdminTransaction(
  transactionId: string
): Promise<Transaction> {
  return requestCatalog<Transaction>(
    `/admin/transactions/${encodeURIComponent(transactionId)}`,
    { method: "GET" },
    CATEGORY_NETWORK_MESSAGE,
    parseTransactionResponse,
    "Failed to load the transaction details. Please try again.",
    { sameOrigin: true }
  );
}

function normalizeCartItem(rawItem: unknown): CartItem | null {
  if (!isRecord(rawItem)) {
    return null;
  }

  if (
    !isNonEmptyString(rawItem.productId) ||
    !isNonEmptyString(rawItem.productName) ||
    !isNonEmptyString(rawItem.storeId) ||
    !isNonEmptyString(rawItem.storeName) ||
    typeof rawItem.unitPrice !== "number" ||
    !Number.isFinite(rawItem.unitPrice) ||
    typeof rawItem.quantity !== "number" ||
    !Number.isSafeInteger(rawItem.quantity) ||
    rawItem.quantity < 1 ||
    typeof rawItem.stockQuantity !== "number" ||
    !Number.isFinite(rawItem.stockQuantity) ||
    typeof rawItem.subtotal !== "number" ||
    !Number.isFinite(rawItem.subtotal)
  ) {
    return null;
  }

  return {
    productId: rawItem.productId,
    productName: rawItem.productName,
    imageUrl: typeof rawItem.imageUrl === "string" ? rawItem.imageUrl : "",
    storeId: rawItem.storeId,
    storeName: rawItem.storeName,
    unitPrice: rawItem.unitPrice,
    unit: typeof rawItem.unit === "string" ? rawItem.unit : "",
    quantity: rawItem.quantity,
    stockQuantity: rawItem.stockQuantity,
    subtotal: rawItem.subtotal,
  };
}

function normalizeCart(rawCart: unknown): Cart | null {
  if (!isRecord(rawCart) || !Array.isArray(rawCart.items)) {
    return null;
  }

  if (
    !isNonEmptyString(rawCart.customerId) ||
    typeof rawCart.totalQuantity !== "number" ||
    !Number.isFinite(rawCart.totalQuantity) ||
    typeof rawCart.subtotal !== "number" ||
    !Number.isFinite(rawCart.subtotal)
  ) {
    return null;
  }

  if (
    rawCart._id !== null &&
    typeof rawCart._id !== "string"
  ) {
    return null;
  }

  if (
    (rawCart.createdAt !== null && typeof rawCart.createdAt !== "string") ||
    (rawCart.updatedAt !== null && typeof rawCart.updatedAt !== "string")
  ) {
    return null;
  }

  const items: CartItem[] = [];

  for (const rawItem of rawCart.items) {
    const item = normalizeCartItem(rawItem);

    if (!item) {
      return null;
    }

    items.push(item);
  }

  return {
    _id: rawCart._id,
    customerId: rawCart.customerId,
    items,
    totalQuantity: rawCart.totalQuantity,
    subtotal: rawCart.subtotal,
    createdAt: rawCart.createdAt,
    updatedAt: rawCart.updatedAt,
  };
}

function parseCartResponse(payload: unknown, status: number): Cart {
  if (!isRecord(payload) || !isRecord(payload.data)) {
    throw new CatalogApiError(
      "The cart API returned an unexpected response format.",
      "INVALID_RESPONSE",
      status
    );
  }

  const cart = normalizeCart(payload.data);

  if (!cart) {
    throw new CatalogApiError(
      "The cart API returned an unexpected response format.",
      "INVALID_RESPONSE",
      status
    );
  }

  return cart;
}

/**
 * Fetches the signed-in customer's cart via GET /api/cart. Requires an
 * authenticated NORMAL_USER session. The request goes to the same-origin
 * Next.js cart proxy, which forwards the session cookie to the backend;
 * the backend scopes the cart to the session customer.
 */
export async function getCart(): Promise<Cart> {
  return requestCatalog<Cart>(
    "/cart",
    { method: "GET" },
    CATEGORY_NETWORK_MESSAGE,
    parseCartResponse,
    "Failed to load your cart. Please try again.",
    { sameOrigin: true }
  );
}

/**
 * Updates a cart item's quantity via
 * PATCH /api/cart/items/:productId with { quantity }. Requires an
 * authenticated NORMAL_USER session. The backend validates stock and
 * returns the updated cart with recalculated subtotals and totals.
 */
export async function updateCartItem(
  productId: string,
  quantity: number
): Promise<Cart> {
  return requestCatalog<Cart>(
    `/cart/items/${encodeURIComponent(productId)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ quantity }),
    },
    CATEGORY_NETWORK_MESSAGE,
    parseCartResponse,
    "Failed to update the cart item quantity. Please try again.",
    { sameOrigin: true }
  );
}

/**
 * Removes a cart item via DELETE /api/cart/items/:productId. Requires an
 * authenticated NORMAL_USER session. The backend returns the updated
 * cart with recalculated subtotals and totals.
 */
export async function removeCartItem(productId: string): Promise<Cart> {
  return requestCatalog<Cart>(
    `/cart/items/${encodeURIComponent(productId)}`,
    { method: "DELETE" },
    CATEGORY_NETWORK_MESSAGE,
    parseCartResponse,
    "Failed to remove the cart item. Please try again.",
    { sameOrigin: true }
  );
}

/**
 * Adds a product to the signed-in customer's cart via
 * POST /api/cart/items with { productId, quantity }. Requires an
 * authenticated NORMAL_USER session. If the product is already in the
 * cart the backend increments its quantity and returns the updated
 * cart with recalculated subtotals and totals.
 */
export async function addCartItem(
  productId: string,
  quantity = 1
): Promise<Cart> {
  return requestCatalog<Cart>(
    "/cart/items",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ productId, quantity }),
    },
    CATEGORY_NETWORK_MESSAGE,
    parseCartResponse,
    "Failed to add the product to your cart. Please try again.",
    { sameOrigin: true }
  );
}
