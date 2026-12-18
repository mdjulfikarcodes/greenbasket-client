"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { useSession } from "@/lib/auth-client";
import { getDashboardPathForRole, normalizeAppRole } from "@/lib/roles";

export default function DashboardRedirectPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const role = normalizeAppRole(session?.user?.role);
  const destination = getDashboardPathForRole(role);

  useEffect(() => {
    if (isPending || !session?.user || !destination) {
      return;
    }

    router.replace(destination);
  }, [isPending, session, destination, router]);

  if (!isPending && session?.user && !destination) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <p className="max-w-md text-center text-sm text-neutral-600">
          Your account role is not supported by the dashboard. Please contact
          support or sign in with an authorized account.
        </p>
      </div>
    );
  }

  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <div className="flex items-center gap-3 text-sm font-medium text-neutral-600">
        <Loader2 className="size-5 animate-spin text-primary" />
        <span>Redirecting to your dashboard...</span>
      </div>
    </div>
  );
}
