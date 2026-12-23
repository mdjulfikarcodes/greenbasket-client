import { Suspense } from "react";

import {
  ResetPasswordPageContent,
  ResetPasswordPageSkeleton,
} from "@/components/features/auth/ResetPasswordPage";

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<ResetPasswordPageSkeleton />}>
      <ResetPasswordPageContent />
    </Suspense>
  );
}
