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
import type { GroceryAssistantProduct } from "@/types/assistant";

export interface GroceryAssistantProductCardProps {
  product: GroceryAssistantProduct;
}

/**
 * Renders one product recommendation returned by the backend AI assistant.
 * Every field comes from the actual backend payload; missing images fall
 * back to a placeholder and the details link uses the existing /shop/[id]
 * product details route.
 */
export function GroceryAssistantProductCard({
  product,
}: GroceryAssistantProductCardProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const discount = getProductDiscount({
    regularPrice: product.regularPrice,
    discountedPrice: product.discountedPrice ?? undefined,
  });
  const displayPrice = product.price;
  const isInStock =
    product.availability === "in_stock" && product.stockQuantity > 0;
  const imageUrl = product.imageUrl.trim();
  const showImageFallback = !imageUrl || failedSrc === imageUrl;
  const unitLabel = product.unit.trim() || "unit not specified";
  const storeName = product.storeName.trim();
  const categoryName = product.categoryName?.trim() ?? "";
  const productHref = `/shop/${encodeURIComponent(product.id)}`;

  return (
    <Card className="group flex h-full flex-col gap-0 overflow-hidden border-0 py-0 shadow-sm ring-1 ring-neutral-200/80 transition-shadow duration-300 hover:shadow-md motion-reduce:transition-none">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-neutral-100">
        {showImageFallback ? (
          <div className="flex h-full w-full items-center justify-center text-neutral-400">
            <ImageOff className="size-7" aria-hidden="true" />
          </div>
        ) : (
          <Image
            src={imageUrl}
            alt={product.productName}
            fill
            unoptimized
            loading="lazy"
            sizes="(min-width: 1280px) 260px, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
            onError={() => setFailedSrc(imageUrl)}
          />
        )}

        {discount ? (
          <Badge className="absolute top-2.5 left-2.5 h-6 gap-1 rounded-full bg-primary px-2.5 text-[11px] font-bold tracking-wide text-primary-foreground shadow-sm">
            <Percent className="size-3" aria-hidden="true" />
            {formatDiscountLabel(discount)}
          </Badge>
        ) : null}

        <Badge
          variant={isInStock ? "secondary" : "destructive"}
          className={cn(
            "absolute top-2.5 right-2.5 h-6 rounded-full px-2.5 text-[11px] font-semibold shadow-xs",
            isInStock
              ? "bg-white/95 text-emerald-800 ring-1 ring-emerald-200 hover:bg-white/95"
              : "bg-red-600 text-white"
          )}
        >
          {isInStock ? "In Stock" : "Out of Stock"}
        </Badge>
      </div>

      <CardContent className="flex flex-1 flex-col gap-2.5 px-4 py-3.5">
        <div className="space-y-1.5">
          {categoryName ? (
            <Badge
              variant="secondary"
              className="h-5 max-w-full gap-1 rounded-full bg-primary/10 px-2 text-[11px] font-semibold text-primary"
            >
              <Tag className="size-3" aria-hidden="true" />
              <span className="truncate">{categoryName}</span>
            </Badge>
          ) : null}

          <h4 className="line-clamp-2 text-sm font-semibold leading-snug text-neutral-900">
            {product.productName}
          </h4>

          {storeName ? (
            <p className="flex items-center gap-1.5 text-xs font-medium text-neutral-500">
              <Store
                className="size-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span className="truncate">{storeName}</span>
            </p>
          ) : null}
        </div>

        <div className="mt-auto space-y-2.5">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-lg font-bold tracking-tight text-primary">
              {formatProductPrice(displayPrice)}
            </span>
            {discount ? (
              <span className="text-xs font-medium text-neutral-400 line-through">
                {formatProductPrice(discount.regularPrice)}
              </span>
            ) : null}
            <span className="text-xs font-medium text-neutral-600">
              per {unitLabel}
            </span>
          </div>

          <Link
            href={productHref}
            aria-label={`View details for ${product.productName}`}
            className={cn(
              buttonVariants({ size: "default" }),
              "h-9 w-full gap-2 rounded-xl text-sm font-semibold shadow-xs"
            )}
          >
            View Details
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
