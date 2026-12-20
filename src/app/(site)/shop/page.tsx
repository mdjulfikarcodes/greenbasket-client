import { Suspense } from "react";

import {
  ShopPageContent,
  ShopPageSkeleton,
} from "@/components/features/shop/ShopPage";

export default function ShopPage() {
  return (
    <Suspense fallback={<ShopPageSkeleton />}>
      <ShopPageContent />
    </Suspense>
  );
}
