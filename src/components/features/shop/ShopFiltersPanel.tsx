"use client";

import { useState, type FormEvent } from "react";
import { cn } from "cn";
import { Search, SlidersHorizontal, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  hasNonDefaultShopQuery,
  parseShopPriceInput,
  SHOP_SEARCH_MAX_LENGTH,
  type ShopQueryState,
} from "@/lib/shop";
import type { ProductAvailability, ProductSort } from "@/types/catalog";

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-white px-2.5 py-1 text-sm shadow-xs transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

const SORT_OPTIONS: ReadonlyArray<{ value: ProductSort; label: string }> = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
];

const AVAILABILITY_OPTIONS: ReadonlyArray<{
  value: ProductAvailability | null;
  label: string;
}> = [
  { value: null, label: "All" },
  { value: "in_stock", label: "In Stock" },
  { value: "out_of_stock", label: "Out of Stock" },
];

export interface ShopFiltersPanelProps {
  query: ShopQueryState;
  onSearchChange: (search: string | null) => void;
  onPriceChange: (minPrice: number | null, maxPrice: number | null) => void;
  onAvailabilityChange: (availability: ProductAvailability | null) => void;
  onSortChange: (sort: ProductSort) => void;
  onClearFilters: () => void;
}

export function ShopFiltersPanel({
  query,
  onSearchChange,
  onPriceChange,
  onAvailabilityChange,
  onSortChange,
  onClearFilters,
}: ShopFiltersPanelProps) {
  const urlSearch = query.search ?? "";
  const urlMinPrice = query.minPrice !== null ? String(query.minPrice) : "";
  const urlMaxPrice = query.maxPrice !== null ? String(query.maxPrice) : "";
  const urlPriceKey = `${urlMinPrice}\u0000${urlMaxPrice}`;

  const [searchDraft, setSearchDraft] = useState(urlSearch);
  const [syncedSearch, setSyncedSearch] = useState(urlSearch);
  const [minPriceDraft, setMinPriceDraft] = useState(urlMinPrice);
  const [maxPriceDraft, setMaxPriceDraft] = useState(urlMaxPrice);
  const [syncedPriceKey, setSyncedPriceKey] = useState(urlPriceKey);
  const [priceError, setPriceError] = useState<string | null>(null);

  if (urlSearch !== syncedSearch) {
    setSyncedSearch(urlSearch);
    setSearchDraft(urlSearch);
  }

  if (urlPriceKey !== syncedPriceKey) {
    setSyncedPriceKey(urlPriceKey);
    setMinPriceDraft(urlMinPrice);
    setMaxPriceDraft(urlMaxPrice);
    setPriceError(null);
  }

  const canClear = hasNonDefaultShopQuery(query);

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmedSearch = searchDraft.trim().slice(0, SHOP_SEARCH_MAX_LENGTH);
    setSearchDraft(trimmedSearch);
    onSearchChange(trimmedSearch.length > 0 ? trimmedSearch : null);
  }

  function handlePriceSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const minDraft = minPriceDraft.trim();
    const maxDraft = maxPriceDraft.trim();
    let parsedMin: number | null = null;
    let parsedMax: number | null = null;

    if (minDraft) {
      parsedMin = parseShopPriceInput(minDraft);

      if (parsedMin === null) {
        setPriceError("Minimum price must be a valid non-negative number.");
        return;
      }
    }

    if (maxDraft) {
      parsedMax = parseShopPriceInput(maxDraft);

      if (parsedMax === null) {
        setPriceError("Maximum price must be a valid non-negative number.");
        return;
      }
    }

    if (parsedMin !== null && parsedMax !== null && parsedMin > parsedMax) {
      setPriceError("Minimum price cannot be greater than maximum price.");
      return;
    }

    setPriceError(null);
    setMinPriceDraft(parsedMin !== null ? String(parsedMin) : "");
    setMaxPriceDraft(parsedMax !== null ? String(parsedMax) : "");
    onPriceChange(parsedMin, parsedMax);
  }

  function handleClearFilters() {
    setSearchDraft("");
    setMinPriceDraft("");
    setMaxPriceDraft("");
    setPriceError(null);
    onClearFilters();
  }

  return (
    <section
      aria-labelledby="shop-search-filter-heading"
      className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-neutral-200/80 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="shop-search-filter-heading"
          className="flex items-center gap-2 text-sm font-semibold text-neutral-900"
        >
          <SlidersHorizontal
            className="size-4 text-primary"
            aria-hidden="true"
          />
          Search &amp; Filter Products
        </h2>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!canClear}
          onClick={handleClearFilters}
          className="h-9 gap-2 border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-700 hover:bg-primary/5 hover:text-primary"
        >
          <X className="size-3.5" aria-hidden="true" />
          Clear Filters
        </Button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
        <form
          onSubmit={handleSearchSubmit}
          role="search"
          aria-label="Search products by name"
          className="md:col-span-2 xl:col-span-5"
        >
          <Label
            htmlFor="shop-search-input"
            className="text-xs font-semibold text-neutral-700"
          >
            Search by Product Name
          </Label>
          <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-400"
                aria-hidden="true"
              />
              <Input
                id="shop-search-input"
                type="search"
                name="search"
                autoComplete="off"
                maxLength={SHOP_SEARCH_MAX_LENGTH}
                placeholder="Search products by name..."
                value={searchDraft}
                onChange={(event) => setSearchDraft(event.target.value)}
                className="h-10 w-full rounded-lg bg-white pr-3 pl-9 text-sm"
              />
            </div>
            <Button
              type="submit"
              size="lg"
              className="h-10 shrink-0 gap-2 rounded-lg px-4 text-sm font-semibold shadow-xs"
            >
              <Search className="size-4" aria-hidden="true" />
              Search
            </Button>
          </div>
        </form>

        <div className="xl:col-span-3">
          <Label
            htmlFor="shop-sort-select"
            className="text-xs font-semibold text-neutral-700"
          >
            Sort By
          </Label>
          <select
            id="shop-sort-select"
            value={query.sort}
            onChange={(event) => onSortChange(event.target.value as ProductSort)}
            className={cn(selectClassName, "mt-1.5")}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="xl:col-span-4">
          <p
            id="shop-availability-label"
            className="text-xs font-semibold text-neutral-700"
          >
            Availability
          </p>
          <div
            role="group"
            aria-labelledby="shop-availability-label"
            className="mt-1.5 flex flex-wrap items-center gap-2"
          >
            {AVAILABILITY_OPTIONS.map((option) => {
              const isActive = query.availability === option.value;

              return (
                <Button
                  key={option.label}
                  type="button"
                  variant={isActive ? "default" : "outline"}
                  size="sm"
                  aria-pressed={isActive}
                  onClick={() => onAvailabilityChange(option.value)}
                  className={cn(
                    "h-10 rounded-full px-3.5 text-xs font-semibold",
                    isActive
                      ? "shadow-xs"
                      : "border-neutral-200 bg-white text-neutral-700 hover:bg-primary/5 hover:text-primary"
                  )}
                >
                  {option.label}
                </Button>
              );
            })}
          </div>
        </div>

        <form
          onSubmit={handlePriceSubmit}
          noValidate
          aria-label="Filter products by price range"
          className="md:col-span-2 xl:col-span-12"
        >
          <div className="rounded-xl border border-neutral-200/80 bg-neutral-50/60 p-3 sm:p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label
                    htmlFor="shop-min-price"
                    className="text-xs font-semibold text-neutral-700"
                  >
                    Min Price
                  </Label>
                  <Input
                    id="shop-min-price"
                    type="number"
                    name="minPrice"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={minPriceDraft}
                    aria-invalid={priceError ? "true" : undefined}
                    onChange={(event) => {
                      setMinPriceDraft(event.target.value);
                      if (priceError) setPriceError(null);
                    }}
                    className="mt-1.5 h-10 w-full rounded-lg bg-white text-sm"
                  />
                </div>
                <div>
                  <Label
                    htmlFor="shop-max-price"
                    className="text-xs font-semibold text-neutral-700"
                  >
                    Max Price
                  </Label>
                  <Input
                    id="shop-max-price"
                    type="number"
                    name="maxPrice"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    placeholder="100.00"
                    value={maxPriceDraft}
                    aria-invalid={priceError ? "true" : undefined}
                    onChange={(event) => {
                      setMaxPriceDraft(event.target.value);
                      if (priceError) setPriceError(null);
                    }}
                    className="mt-1.5 h-10 w-full rounded-lg bg-white text-sm"
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="outline"
                size="lg"
                className="h-10 shrink-0 rounded-lg border-neutral-200 bg-white px-4 text-sm font-semibold hover:bg-primary/5 hover:text-primary"
              >
                Apply Price
              </Button>
            </div>

            <p className="mt-2 text-xs text-neutral-500">
              Filters use each product&apos;s effective price (discounted price
              when available, otherwise regular price).
            </p>

            {priceError ? (
              <p
                role="alert"
                className="mt-2 text-xs font-medium text-destructive"
              >
                {priceError}
              </p>
            ) : null}
          </div>
        </form>
      </div>
    </section>
  );
}
