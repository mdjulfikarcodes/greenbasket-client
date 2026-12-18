"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { DashboardAccessDenied } from "@/components/dashboard/DashboardStates";
import { Toaster } from "@/components/ui/sonner";
import { DASHBOARD_ROLE_META } from "@/constants/dashboard";
import { getAuthErrorMessage } from "@/lib/auth-utils";
import { signOut, useSession } from "@/lib/auth-client";
import {
  getDashboardPathForRole,
  getRequiredRoleForPath,
  normalizeAppRole,
} from "@/lib/roles";

export function DashboardShellSkeleton({
  message = "Loading dashboard...",
}: {
  message?: string;
}) {
  return (
    <div className="flex min-h-[60vh] w-full flex-1 items-center justify-center bg-neutral-50/60 px-4">
      <div className="flex items-center gap-3 text-sm font-medium text-neutral-600">
        <Loader2 className="size-5 animate-spin text-primary" />
        <span>{message}</span>
      </div>
    </div>
  );
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const user = session?.user;
  const role = normalizeAppRole(user?.role);
  const rawRole =
    typeof user?.role === "string" ? user.role : undefined;
  const requiredRole = getRequiredRoleForPath(pathname);
  const ownDashboardPath = getDashboardPathForRole(role);

  useEffect(() => {
    if (isPending || user) {
      return;
    }

    const search =
      typeof window !== "undefined" ? window.location.search : "";
    const target = `${pathname}${search}`;

    router.replace(`/login?redirect=${encodeURIComponent(target)}`);
  }, [isPending, user, pathname, router]);

  async function handleLogout() {
    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);

    try {
      const { error } = await signOut();

      if (error) {
        toast.error(getAuthErrorMessage(error, "Unable to log out. Please try again."));
        setIsLoggingOut(false);
        return;
      }

      toast.success("Logged out successfully.");
      router.replace("/login");
      router.refresh();
    } catch (error) {
      toast.error(
        getAuthErrorMessage(
          error,
          "Unable to reach the authentication server. Please try again."
        )
      );
      setIsLoggingOut(false);
    }
  }

  if (isPending) {
    return <DashboardShellSkeleton />;
  }

  if (!user) {
    return <DashboardShellSkeleton message="Redirecting to login..." />;
  }

  if (!role) {
    return (
      <>
        <DashboardAccessDenied
          userRole={null}
          ownDashboardPath={null}
          userRoleFromSession={rawRole}
          onLogout={handleLogout}
          isLoggingOut={isLoggingOut}
        />
        <Toaster position="top-right" />
      </>
    );
  }

  if (requiredRole && role !== requiredRole) {
    return (
      <>
        <DashboardAccessDenied
          userRole={role}
          ownDashboardPath={ownDashboardPath}
          onLogout={handleLogout}
          isLoggingOut={isLoggingOut}
        />
        <Toaster position="top-right" />
      </>
    );
  }

  const meta = DASHBOARD_ROLE_META[role];

  return (
    <div className="flex w-full flex-1 bg-neutral-50/60">
      <DashboardSidebar
        role={role}
        pathname={pathname}
        mobileOpen={mobileOpen}
        onMobileOpenChange={setMobileOpen}
        onLogout={handleLogout}
        isLoggingOut={isLoggingOut}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardHeader
          title={meta.title}
          subtitle={meta.subtitle}
          user={{
            name: user.name,
            email: user.email,
            image: user.image,
          }}
          role={role}
          onMenuClick={() => setMobileOpen(true)}
          onLogout={handleLogout}
          isLoggingOut={isLoggingOut}
        />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      <Toaster position="top-right" />
    </div>
  );
}
