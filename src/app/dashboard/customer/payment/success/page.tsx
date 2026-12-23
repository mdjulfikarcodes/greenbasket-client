import { Suspense } from "react";

import {
  PaymentResultPage,
  PaymentResultSkeleton,
} from "@/components/features/payment/PaymentResultPage";

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<PaymentResultSkeleton />}>
      <PaymentResultPage variant="success" />
    </Suspense>
  );
}
