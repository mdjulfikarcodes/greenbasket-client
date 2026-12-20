import type { LucideIcon } from "lucide-react";
import { cn } from "cn";

import { Card, CardContent } from "@/components/ui/card";

type StatValueFormat = "number" | "currency";

export type StatCurrency = "USD" | "BDT";

const CURRENCY_FORMATTERS: Record<StatCurrency, Intl.NumberFormat> = {
  USD: new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }),
  BDT: new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    currencyDisplay: "narrowSymbol",
    maximumFractionDigits: 2,
  }),
};

export interface DashboardStatCardProps {
  title: string;
  value: number | string | null | undefined;
  icon: LucideIcon;
  format?: StatValueFormat;
  currency?: StatCurrency;
  description?: string;
}

function formatStatValue(
  value: number | string | null | undefined,
  format: StatValueFormat,
  currency: StatCurrency
): string {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  if (typeof value === "string") {
    return value;
  }

  if (format === "currency") {
    return CURRENCY_FORMATTERS[currency].format(value);
  }

  return new Intl.NumberFormat("en-US").format(value);
}

export function DashboardStatCard({
  title,
  value,
  icon: Icon,
  format = "number",
  currency = "USD",
  description,
}: DashboardStatCardProps) {
  const hasValue = value !== null && value !== undefined && value !== "";
  const formattedValue = formatStatValue(value, format, currency);

  return (
    <Card className="border-0 py-5 shadow-sm ring-1 ring-neutral-200/80 transition-shadow duration-200 hover:shadow-md">
      <CardContent className="flex items-start justify-between gap-4 px-5">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium text-neutral-500">{title}</p>
          <p
            className={cn(
              "text-2xl font-bold tracking-tight",
              hasValue ? "text-neutral-900" : "text-neutral-400"
            )}
          >
            {formattedValue}
          </p>
          {description ? (
            <p className="text-xs leading-relaxed text-neutral-500">
              {description}
            </p>
          ) : null}
        </div>

        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="size-5" />
        </span>
      </CardContent>
    </Card>
  );
}

export function DashboardStatCardSkeleton() {
  return (
    <Card className="border-0 py-5 shadow-sm ring-1 ring-neutral-200/80">
      <CardContent className="flex items-start justify-between gap-4 px-5">
        <div className="flex-1 space-y-3">
          <div className="h-4 w-24 animate-pulse rounded-md bg-neutral-200" />
          <div className="h-7 w-20 animate-pulse rounded-md bg-neutral-200" />
        </div>
        <div className="size-10 animate-pulse rounded-xl bg-neutral-200" />
      </CardContent>
    </Card>
  );
}
