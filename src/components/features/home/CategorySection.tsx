"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ImageOff } from "lucide-react";

import { Card } from "@/components/ui/card";
import { useCategories } from "@/hooks/useCatalog";

import { HomeSectionState } from "./HomeSectionState";

const CATEGORY_SKELETON_COUNT = 5;

function getCategoryShopHref(categoryId: string): string {
  return `/shop?categoryId=${encodeURIComponent(categoryId)}`;
}

export function CategorySection() {
  const { data: categories, isLoading, error, refetch } = useCategories();
  const items = categories ?? [];

  return (
    <section
      aria-labelledby="home-categories-heading"
      className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
    >
      <div>
        <h2
          id="home-categories-heading"
          className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl"
        >
          Shop by Category
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-neutral-600 sm:text-base">
          Explore fresh departments and everyday essentials from GreenBasket.
        </p>
      </div>

      <div className="mt-8">
        {isLoading ? (
          <>
            <p role="status" className="sr-only">
              Loading categories...
            </p>
            <div
              aria-hidden="true"
              className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5"
            >
              {Array.from({ length: CATEGORY_SKELETON_COUNT }).map(
                (_, index) => (
                  <div
                    key={index}
                    className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-neutral-200/80"
                  >
                    <div className="aspect-[4/3] w-full animate-pulse bg-neutral-200/80" />
                    <div className="px-4 py-3">
                      <div className="h-4 w-2/3 animate-pulse rounded-md bg-neutral-200" />
                    </div>
                  </div>
                )
              )}
            </div>
          </>
        ) : error ? (
          <HomeSectionState
            variant="error"
            title="Unable to load categories"
            message={error}
            onRetry={refetch}
          />
        ) : items.length === 0 ? (
          <HomeSectionState
            variant="empty"
            title="No categories available yet"
            message="Categories will appear here as soon as they are added to the store."
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {items.map((category) => (
              <Link
                key={category._id}
                href={getCategoryShopHref(category._id)}
                aria-label={`Shop ${category.categoryName}`}
                className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <Card className="flex h-full flex-col gap-0 overflow-hidden border-0 py-0 shadow-sm ring-1 ring-neutral-200/80 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-md group-hover:ring-primary/30">
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100">
                    {category.imageUrl ? (
                      <Image
                        src={category.imageUrl}
                        alt={category.categoryName}
                        fill
                        unoptimized
                        loading="lazy"
                        sizes="(min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-neutral-400">
                        <ImageOff className="size-7" />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 px-4 py-3">
                    <span className="truncate text-sm font-semibold text-neutral-900">
                      {category.categoryName}
                    </span>
                    <ArrowUpRight className="size-4 shrink-0 text-neutral-400 transition-colors group-hover:text-primary" />
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
