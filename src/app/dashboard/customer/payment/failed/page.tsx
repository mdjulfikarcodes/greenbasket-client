import { Suspense } from "react";

import {
  PaymentResultPage,
  PaymentResultSkeleton,
} from "@/components/features/payment/PaymentResultPage";

export default function PaymentFailedPage() {
  return (
    <Suspense fallback={<PaymentResultSkeleton />}>
      <PaymentResultPage variant="failed" />
    </Suspense>
  );
}
