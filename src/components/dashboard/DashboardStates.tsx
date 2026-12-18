"use client";

import Link from "next/link";
import {
  Inbox,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getRoleLabel, type AppRole } from "@/lib/roles";

export interface DashboardApiNoticeProps {
  variant: "error" | "unavailable";
  title: string;
  message: string;
  onRetry?: () => void;
}

export function DashboardApiNotice({
  variant,
  title,
  message,
  onRetry,
}: DashboardApiNoticeProps) {
  const isUnavailable = variant === "unavailable";
  const Icon = isUnavailable ? Inbox : TriangleAlert;

  return (
    <Card
      className={
        isUnavailable
          ? "border-0 bg-neutral-50 shadow-sm ring-1 ring-neutral-200/80"
          : "border-0 bg-destructive/5 shadow-sm ring-1 ring-destructive/20"
      }
    >
      <CardContent className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span
            className={
              isUnavailable
                ? "flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
                : "flex size-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive"
            }
          >
            <Icon className="size-5" />
          </span>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-neutral-900">{title}</p>
            <p className="text-sm text-neutral-600">{message}</p>
          </div>
        </div>

        {onRetry ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="shrink-0 gap-2 border-neutral-200 bg-white"
          >
            <RefreshCw className="size-3.5" />
            Retry
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

export interface DashboardAccessDeniedProps {
  userRole: AppRole | null;
  ownDashboardPath: string | null;
  userRoleFromSession?: string | null;
  onLogout: () => void;
  isLoggingOut?: boolean;
}

export function DashboardAccessDenied({
  userRole,
  ownDashboardPath,
  userRoleFromSession,
  onLogout,
  isLoggingOut = false,
}: DashboardAccessDeniedProps) {
  const roleLabel = userRole ? getRoleLabel(userRole) : userRoleFromSession?.trim();

  return (
    <div className="flex flex-1 items-center justify-center bg-neutral-50/60 px-4 py-12">
      <Card className="w-full max-w-lg border-0 shadow-sm ring-1 ring-neutral-200/80">
        <CardHeader className="items-center text-center">
          <span className="mb-2 flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <ShieldAlert className="size-6" />
          </span>
          <CardTitle className="text-xl font-bold text-neutral-900">
            Access denied
          </CardTitle>
          <CardDescription className="max-w-md text-sm leading-relaxed text-neutral-600">
            You do not have permission to view this dashboard.
            {roleLabel ? ` Your account role is ${roleLabel}.` : ""}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-3 px-6 pb-6 sm:flex-row sm:justify-center">
          {ownDashboardPath ? (
            <Link
              href={ownDashboardPath}
              className={buttonVariants({
                variant: "default",
                size: "sm",
              })}
            >
              Go to my dashboard
            </Link>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLoggingOut}
            onClick={onLogout}
            className="gap-2 border-neutral-200 bg-white"
          >
            {isLoggingOut ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <LogOut className="size-3.5" />
            )}
            Sign out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
