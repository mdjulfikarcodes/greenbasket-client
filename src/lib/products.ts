import type { Product } from "@/types/catalog";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 2,
});

export interface ProductDiscount {
  regularPrice: number;
  discountedPrice: number;
  savings: number;
  percentage: number;
}

export function formatProductPrice(value: number): string {
  return currencyFormatter.format(value);
}

export function getProductDiscount(
  product: Pick<Product, "regularPrice" | "discountedPrice">
): ProductDiscount | null {
  const { regularPrice, discountedPrice } = product;

  if (
    typeof discountedPrice !== "number" ||
    !Number.isFinite(discountedPrice) ||
    !Number.isFinite(regularPrice) ||
    discountedPrice < 0 ||
    discountedPrice >= regularPrice
  ) {
    return null;
  }

  const savings = regularPrice - discountedPrice;
  const percentage =
    regularPrice > 0 ? Math.round((savings / regularPrice) * 100) : 0;

  return {
    regularPrice,
    discountedPrice,
    savings,
    percentage,
  };
}

export function formatDiscountLabel(discount: ProductDiscount): string {
  if (discount.percentage > 0) {
    return `${discount.percentage}% OFF`;
  }

  return `Save ${formatProductPrice(discount.savings)}`;
}
