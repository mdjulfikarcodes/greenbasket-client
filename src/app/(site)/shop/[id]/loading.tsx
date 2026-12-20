import { ProductDetailsSkeleton } from "@/components/features/product/ProductDetails";

export default function ProductDetailsLoading() {
  return <ProductDetailsSkeleton statusText="Loading product details..." />;
}
