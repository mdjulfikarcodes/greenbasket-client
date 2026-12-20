"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "cn";
import { ArrowRight, ImageOff, Percent, Store, Tag } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  formatDiscountLabel,
  formatProductPrice,
  getProductDiscount,
} from "@/lib/products";
import type { Product } from "@/types/catalog";

export interface ShopProductCardProps {
  product: Product;
}

export function ShopProductCard({ product }: ShopProductCardProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const discount = getProductDiscount(product);
  const displayPrice = discount?.discountedPrice ?? product.regularPrice;
  const isInStock = product.stockQuantity > 0;
  const categoryName =
    product.category?.categoryName?.trim() || "Uncategorized";
  const unitLabel = product.unit.trim() || "Not specified";
  const imageUrl = product.imageUrl.trim();
  const showImageFallback = !imageUrl || failedSrc === imageUrl;
  const productHref = `/shop/${encodeURIComponent(product._id)}`;

  return (
    <Card className="group flex h-full flex-col gap-0 overflow-hidden border-0 py-0 shadow-sm ring-1 ring-neutral-200/80 transition-all duration-300 ease-out hover:-translate-y-0.5 hover:shadow-md hover:ring-primary/30 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100">
        {showImageFallback ? (
          <div className="flex h-full w-full items-center justify-center text-neutral-400">
            <ImageOff className="size-8" aria-hidden="true" />
          </div>
        ) : (
          <Image
            src={imageUrl}
            alt={product.productName}
            fill
            unoptimized
            loading="lazy"
            sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
            onError={() => setFailedSrc(imageUrl)}
          />
        )}

        {discount ? (
          <Badge className="absolute top-3 left-3 h-6 gap-1 rounded-full bg-primary px-2.5 text-[11px] font-bold tracking-wide text-primary-foreground shadow-sm">
            <Percent className="size-3" aria-hidden="true" />
            {formatDiscountLabel(discount)}
          </Badge>
        ) : null}

        <Badge
          variant={isInStock ? "secondary" : "destructive"}
          className={cn(
            "absolute top-3 right-3 h-6 rounded-full px-2.5 text-[11px] font-semibold shadow-xs",
            isInStock
              ? "bg-white/95 text-emerald-800 ring-1 ring-emerald-200 hover:bg-white/95"
              : "bg-red-600 text-white"
          )}
        >
          {isInStock ? "In Stock" : "Out of Stock"}
        </Badge>
      </div>

      <CardContent className="flex flex-1 flex-col gap-3 px-4 py-4 sm:px-5">
        <div className="space-y-2">
          <Badge
            variant="secondary"
            className="h-6 max-w-full gap-1.5 rounded-full bg-primary/10 px-2.5 text-xs font-semibold text-primary"
          >
            <Tag className="size-3" aria-hidden="true" />
            <span className="truncate">{categoryName}</span>
          </Badge>

          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-neutral-900 sm:text-base">
            {product.productName}
          </h3>

          {product.store?.storeName ? (
            <p className="flex items-center gap-1.5 text-xs font-medium text-neutral-500">
              <Store
                className="size-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span className="truncate">{product.store.storeName}</span>
            </p>
          ) : null}
        </div>

        <div className="mt-auto space-y-3">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-xl font-bold tracking-tight text-primary">
                {formatProductPrice(displayPrice)}
              </span>

              {discount ? (
                <span className="text-sm font-medium text-neutral-400 line-through">
                  {formatProductPrice(discount.regularPrice)}
                </span>
              ) : null}
            </div>

            {discount ? (
              <p className="text-xs font-medium text-emerald-700">
                You save {formatProductPrice(discount.savings)} with this offer
              </p>
            ) : (
              <p className="text-xs font-medium text-neutral-500">
                No discount available
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-neutral-100 pt-2 text-xs text-neutral-500">
              <span>
                Unit:{" "}
                <span className="font-semibold text-neutral-800">
                  {unitLabel}
                </span>
              </span>
              <span
                className={cn(
                  "font-semibold",
                  isInStock ? "text-emerald-700" : "text-destructive"
                )}
              >
                {isInStock
                  ? `${product.stockQuantity} ${
                      product.stockQuantity === 1 ? "unit" : "units"
                    } available`
                  : "Out of stock"}
              </span>
            </div>
          </div>

          <Link
            href={productHref}
            className={cn(
              buttonVariants({ size: "default" }),
              "group/details h-10 w-full gap-2 rounded-xl text-sm font-semibold shadow-xs"
            )}
          >
            View Details
            <ArrowRight
              className="size-4 transition-transform duration-200 group-hover/details:translate-x-0.5 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export function ShopProductCardSkeleton() {
  return (
    <Card
      aria-hidden="true"
      className="flex h-full flex-col gap-0 overflow-hidden border-0 py-0 shadow-sm ring-1 ring-neutral-200/80"
    >
      <div className="aspect-[4/3] w-full animate-pulse bg-neutral-200/80" />
      <CardContent className="flex flex-1 flex-col gap-3 px-4 py-4 sm:px-5">
        <div className="space-y-2">
          <div className="h-6 w-24 animate-pulse rounded-full bg-neutral-200" />
          <div className="h-4 w-4/5 animate-pulse rounded-md bg-neutral-200" />
          <div className="h-4 w-3/5 animate-pulse rounded-md bg-neutral-200" />
          <div className="h-3 w-1/2 animate-pulse rounded-md bg-neutral-200" />
        </div>
        <div className="mt-auto space-y-3">
          <div className="h-6 w-2/3 animate-pulse rounded-md bg-neutral-200" />
          <div className="h-3 w-1/2 animate-pulse rounded-md bg-neutral-200" />
          <div className="h-10 w-full animate-pulse rounded-xl bg-neutral-200" />
        </div>
      </CardContent>
    </Card>
  );
}
