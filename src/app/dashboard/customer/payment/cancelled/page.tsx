import { Suspense } from "react";

import {
  PaymentResultPage,
  PaymentResultSkeleton,
} from "@/components/features/payment/PaymentResultPage";

export default function PaymentCancelledPage() {
  return (
    <Suspense fallback={<PaymentResultSkeleton />}>
      <PaymentResultPage variant="cancelled" />
    </Suspense>
  );
}
