"use client";

import { useCallback, useEffect, useState } from "react";

import {
  CatalogApiError,
  getAllProducts,
  getCategories,
  getProducts,
  getStoreManagerOrders,
  getStoreManagers,
  getStores,
  type CatalogErrorCode,
} from "@/services/catalog";
import { getProductDiscount } from "@/lib/products";
import type {
  Category,
  OrderListResult,
  Product,
  Store,
  StoreManagerProfile,
} from "@/types/catalog";

export interface CatalogResourceState<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  errorCode: CatalogErrorCode | null;
  refetch: () => void;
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

  return { data, isLoading, error, errorCode, refetch };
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

export function useAllProducts(): CatalogResourceState<Product[]> {
  return useCatalogResource(getAllProducts, "Unable to load products.");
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
