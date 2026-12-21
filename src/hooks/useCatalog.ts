"use client";

import {
  useCallback,
  useEffect,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";

import {
  CatalogApiError,
  getAdminTransaction,
  getAdminTransactions,
  getAllProducts,
  getCart,
  getCategories,
  getCustomerOrders,
  getProductById,
  getProducts,
  getStoreManagerOrders,
  getStoreManagers,
  getStores,
  type CatalogErrorCode,
  type GetProductsOptions,
} from "@/services/catalog";
import { getProductDiscount } from "@/lib/products";
import type {
  Cart,
  Category,
  OrderListResult,
  PaymentStatus,
  Product,
  ProductListResult,
  Store,
  StoreManagerProfile,
  Transaction,
  TransactionListResult,
} from "@/types/catalog";

export interface CatalogResourceState<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  errorCode: CatalogErrorCode | null;
  refetch: () => void;
  setData: Dispatch<SetStateAction<T | null>>;
}

function useCatalogResource<T>(
  load: () => Promise<T>,
  fallbackMessage: string
): CatalogResourceState<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<CatalogErrorCode | null>(null);
  const [requestToken, setRequestToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    load()
      .then((result) => {
        if (cancelled) {
          return;
        }

        setData(result);
        setError(null);
        setErrorCode(null);
        setIsLoading(false);
      })
      .catch((caughtError: unknown) => {
        if (cancelled) {
          return;
        }

        setData(null);
        setError(
          caughtError instanceof Error ? caughtError.message : fallbackMessage
        );
        setErrorCode(
          caughtError instanceof CatalogApiError ? caughtError.code : "SERVER"
        );
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [load, fallbackMessage, requestToken]);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setErrorCode(null);
    setRequestToken((current) => current + 1);
  }, []);

  return { data, isLoading, error, errorCode, refetch, setData };
}

export function useCategories(): CatalogResourceState<Category[]> {
  return useCatalogResource(getCategories, "Unable to load categories.");
}

export function useFeaturedProducts(
  limit = 8
): CatalogResourceState<Product[]> {
  const load = useCallback(
    () => getProducts({ limit }).then((result) => result.products),
    [limit]
  );

  return useCatalogResource(load, "Unable to load featured products.");
}

export function useSpecialOfferProducts(
  limit = 100
): CatalogResourceState<Product[]> {
  const load = useCallback(
    () =>
      getProducts({ limit }).then((result) =>
        result.products.filter((product) => getProductDiscount(product) !== null)
      ),
    [limit]
  );

  return useCatalogResource(load, "Unable to load special offers.");
}

export function useProducts(limit = 100): CatalogResourceState<Product[]> {
  const load = useCallback(
    () => getProducts({ limit }).then((result) => result.products),
    [limit]
  );

  return useCatalogResource(load, "Unable to load products.");
}

export function useAllProducts(
  categoryId?: string
): CatalogResourceState<Product[]> {
  const load = useCallback(
    () => getAllProducts({ categoryId }),
    [categoryId]
  );

  return useCatalogResource(load, "Unable to load products.");
}

export function useProductList(
  options: GetProductsOptions = {}
): CatalogResourceState<ProductListResult> {
  const {
    page = 1,
    limit = 12,
    categoryId,
    search,
    minPrice,
    maxPrice,
    availability,
    sort,
  } = options;
  const load = useCallback(
    () =>
      getProducts({
        page,
        limit,
        categoryId,
        search,
        minPrice,
        maxPrice,
        availability,
        sort,
      }),
    [page, limit, categoryId, search, minPrice, maxPrice, availability, sort]
  );

  return useCatalogResource(load, "Unable to load products.");
}

export function useStores(): CatalogResourceState<Store[]> {
  return useCatalogResource(getStores, "Unable to load stores.");
}

export function useStoreManagers(): CatalogResourceState<StoreManagerProfile[]> {
  return useCatalogResource(getStoreManagers, "Unable to load store managers.");
}

export function useStoreManagerOrders(
  page = 1,
  limit = 10
): CatalogResourceState<OrderListResult> {
  const load = useCallback(
    () => getStoreManagerOrders(page, limit),
    [page, limit]
  );

  return useCatalogResource(load, "Unable to load orders.");
}

export function useCustomerOrders(
  page = 1,
  limit = 10
): CatalogResourceState<OrderListResult> {
  const load = useCallback(() => getCustomerOrders(page, limit), [page, limit]);

  return useCatalogResource(load, "Unable to load your orders.");
}

export function useCart(): CatalogResourceState<Cart> {
  return useCatalogResource(getCart, "Unable to load your cart.");
}

export function useAdminTransactions(
  page = 1,
  limit = 10,
  paymentStatus?: PaymentStatus
): CatalogResourceState<TransactionListResult> {
  const load = useCallback(
    () => getAdminTransactions(page, limit, paymentStatus),
    [page, limit, paymentStatus]
  );

  return useCatalogResource(load, "Unable to load transactions.");
}

export function useAdminTransaction(
  transactionId: string
): CatalogResourceState<Transaction> {
  const load = useCallback(
    () => getAdminTransaction(transactionId),
    [transactionId]
  );

  return useCatalogResource(load, "Unable to load transaction details.");
}

export function useProduct(
  productId: string
): CatalogResourceState<Product> {
  const load = useCallback(
    () => getProductById(productId),
    [productId]
  );

  return useCatalogResource(load, "Unable to load product details.");
}
