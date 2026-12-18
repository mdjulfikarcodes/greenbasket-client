"use client";

import { useCallback, useEffect, useState } from "react";

import {
  DashboardOverviewError,
  type DashboardOverviewErrorCode,
} from "@/services/dashboard";

export interface DashboardOverviewState<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  errorCode: DashboardOverviewErrorCode | null;
  refetch: () => void;
}

export function useDashboardOverview<T>(
  fetcher: () => Promise<T>
): DashboardOverviewState<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] =
    useState<DashboardOverviewErrorCode | null>(null);
  const [requestToken, setRequestToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    fetcher()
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
          caughtError instanceof Error
            ? caughtError.message
            : "Unable to load the dashboard overview."
        );
        setErrorCode(
          caughtError instanceof DashboardOverviewError
            ? caughtError.code
            : "SERVER"
        );
        setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fetcher, requestToken]);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setErrorCode(null);
    setRequestToken((current) => current + 1);
  }, []);

  return { data, isLoading, error, errorCode, refetch };
}
