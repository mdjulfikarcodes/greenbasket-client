import { Suspense } from "react";

import {
  PaymentResultPage,
  PaymentResultSkeleton,
} from "@/components/features/payment/PaymentResultPage";

export default function PaymentPendingPage() {
  return (
    <Suspense fallback={<PaymentResultSkeleton />}>
      <PaymentResultPage variant="pending" />
    </Suspense>
  );
}
