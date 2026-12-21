import type { ProductAvailability, ProductSort } from "@/types/catalog";

export const SHOP_PAGE_PATH = "/shop";
export const SHOP_PAGE_LIMIT = 12;
export const SHOP_SEARCH_MAX_LENGTH = 200;

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;
const NON_NEGATIVE_NUMBER_PATTERN = /^(?:\d+|\d*\.\d+)$/;
const POSITIVE_INTEGER_PATTERN = /^[1-9]\d*$/;

export interface ShopQueryState {
  search: string | null;
  categoryId: string | null;
  minPrice: number | null;
  maxPrice: number | null;
  availability: ProductAvailability | null;
  sort: ProductSort;
  page: number;
}

export interface ShopQueryReader {
  get(name: string): string | null;
}

export const DEFAULT_SHOP_QUERY: ShopQueryState = {
  search: null,
  categoryId: null,
  minPrice: null,
  maxPrice: null,
  availability: null,
  sort: "newest",
  page: 1,
};

function parseSearchParam(value: string | null): string | null {
  const trimmedValue = value?.trim();

  if (
    !trimmedValue ||
    trimmedValue.length > SHOP_SEARCH_MAX_LENGTH
  ) {
    return null;
  }

  return trimmedValue;
}

function parseCategoryParam(value: string | null): string | null {
  const trimmedValue = value?.trim();

  if (!trimmedValue || !OBJECT_ID_PATTERN.test(trimmedValue)) {
    return null;
  }

  return trimmedValue;
}

export function parseShopPriceInput(value: string): number | null {
  const trimmedValue = value.trim();

  if (!trimmedValue || !NON_NEGATIVE_NUMBER_PATTERN.test(trimmedValue)) {
    return null;
  }

  const parsedValue = Number(trimmedValue);

  return Number.isFinite(parsedValue) && parsedValue >= 0 ? parsedValue : null;
}

function parsePriceParam(value: string | null): number | null {
  return value === null ? null : parseShopPriceInput(value);
}

function parseAvailabilityParam(
  value: string | null
): ProductAvailability | null {
  const normalizedValue = value?.trim().toLowerCase();

  if (normalizedValue === "in_stock" || normalizedValue === "available") {
    return "in_stock";
  }

  if (
    normalizedValue === "out_of_stock" ||
    normalizedValue === "unavailable"
  ) {
    return "out_of_stock";
  }

  return null;
}

function parseSortParam(value: string | null): ProductSort {
  const normalizedValue = value?.trim().toLowerCase().replace(/[\s-]+/g, "_");

  switch (normalizedValue) {
    case "price_asc":
    case "priceasc":
    case "price_ascending":
    case "price_low_to_high":
    case "pricelowtohigh":
    case "price_low_high":
    case "price_low":
    case "low_to_high":
    case "lowtohigh":
    case "lowest_price":
      return "price_asc";
    case "price_desc":
    case "pricedesc":
    case "price_descending":
    case "price_high_to_low":
    case "pricehightolow":
    case "price_high_low":
    case "price_high":
    case "high_to_low":
    case "hightolow":
    case "highest_price":
      return "price_desc";
    default:
      return "newest";
  }
}

function parsePageParam(value: string | null): number {
  const trimmedValue = value?.trim();

  if (!trimmedValue || !POSITIVE_INTEGER_PATTERN.test(trimmedValue)) {
    return 1;
  }

  const parsedValue = Number(trimmedValue);

  return Number.isSafeInteger(parsedValue) && parsedValue >= 1
    ? parsedValue
    : 1;
}

export function parseShopQuery(searchParams: ShopQueryReader): ShopQueryState {
  const search = parseSearchParam(searchParams.get("search"));
  const categoryId = parseCategoryParam(searchParams.get("categoryId"));
  let minPrice = parsePriceParam(searchParams.get("minPrice"));
  let maxPrice = parsePriceParam(searchParams.get("maxPrice"));
  const availability = parseAvailabilityParam(
    searchParams.get("availability")
  );
  const sort = parseSortParam(searchParams.get("sort"));
  const page = parsePageParam(searchParams.get("page"));

  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    minPrice = null;
    maxPrice = null;
  }

  return {
    search,
    categoryId,
    minPrice,
    maxPrice,
    availability,
    sort,
    page,
  };
}

export function buildShopSearchParams(query: ShopQueryState): URLSearchParams {
  const searchParams = new URLSearchParams();

  if (query.categoryId) {
    searchParams.set("categoryId", query.categoryId);
  }

  if (query.search) {
    searchParams.set("search", query.search);
  }

  if (query.minPrice !== null) {
    searchParams.set("minPrice", String(query.minPrice));
  }

  if (query.maxPrice !== null) {
    searchParams.set("maxPrice", String(query.maxPrice));
  }

  if (query.availability) {
    searchParams.set("availability", query.availability);
  }

  if (query.sort !== "newest") {
    searchParams.set("sort", query.sort);
  }

  if (query.page > 1) {
    searchParams.set("page", String(query.page));
  }

  return searchParams;
}

export function getShopHref(query: ShopQueryState): string {
  const queryString = buildShopSearchParams(query).toString();

  return queryString ? `${SHOP_PAGE_PATH}?${queryString}` : SHOP_PAGE_PATH;
}

export function hasActiveShopFilters(query: ShopQueryState): boolean {
  return (
    query.search !== null ||
    query.categoryId !== null ||
    query.minPrice !== null ||
    query.maxPrice !== null ||
    query.availability !== null
  );
}

export function hasNonDefaultShopQuery(query: ShopQueryState): boolean {
  return hasActiveShopFilters(query) || query.sort !== "newest" || query.page > 1;
}
