import { cn } from "cn";
import { Inbox, RefreshCw, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

export interface HomeSectionStateProps {
  variant: "empty" | "error";
  title: string;
  message: string;
  onRetry?: () => void;
}

export function HomeSectionState({
  variant,
  title,
  message,
  onRetry,
}: HomeSectionStateProps) {
  const isError = variant === "error";
  const Icon = isError ? TriangleAlert : Inbox;

  return (
    <div
      role={isError ? "alert" : undefined}
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed px-6 py-12 text-center",
        isError
          ? "border-destructive/30 bg-destructive/5"
          : "border-neutral-200 bg-neutral-50/70"
      )}
    >
      <span
        className={cn(
          "flex size-12 items-center justify-center rounded-2xl",
          isError
            ? "bg-destructive/10 text-destructive"
            : "bg-primary/10 text-primary"
        )}
      >
        <Icon className="size-6" />
      </span>

      <div className="space-y-1">
        <p className="text-sm font-semibold text-neutral-900">{title}</p>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-neutral-600">
          {message}
        </p>
      </div>

      {onRetry ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="mt-1 gap-2 border-neutral-200 bg-white"
        >
          <RefreshCw className="size-3.5" />
          Try again
        </Button>
      ) : null}
    </div>
  );
}
