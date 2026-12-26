import { BarChart3, TrendingUp } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { DashboardChartPanel, DashboardChartPoint } from "@/types/dashboard";

export interface DashboardChartsProps {
  charts: DashboardChartPanel[];
  isLoading?: boolean;
}

function BarChart({ data }: { data: DashboardChartPoint[] }) {
  const maxValue = Math.max(...data.map((point) => point.value), 0);

  return (
    <div className="flex h-52 items-end gap-2 sm:gap-3">
      {data.map((point) => {
        const heightPercentage =
          maxValue > 0 ? Math.max((point.value / maxValue) * 100, 2) : 0;

        return (
          <div
            key={point.label}
            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
          >
            <div className="flex w-full flex-1 items-end">
              <div
                className="w-full rounded-t-md bg-primary/80 transition-all duration-300 hover:bg-primary"
                style={{ height: `${heightPercentage}%` }}
                title={`${point.label}: ${point.value}`}
              />
            </div>
            <span className="w-full truncate text-center text-[11px] font-medium text-neutral-500">
              {point.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function ChartPanel({
  chart,
  isLoading,
}: {
  chart: DashboardChartPanel;
  isLoading?: boolean;
}) {
  const chartData = chart.data ?? [];
  const hasData = chartData.some((point) => point.value > 0);

  return (
    <Card className="border-0 shadow-sm ring-1 ring-neutral-200/80">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-neutral-900">
          <BarChart3 className="size-4 text-primary" />
          {chart.title}
        </CardTitle>
        {chart.description ? (
          <CardDescription>{chart.description}</CardDescription>
        ) : null}
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex h-52 items-end gap-3">
            {[45, 70, 55, 85, 60, 75].map((height, index) => (
              <div
                key={index}
                className="flex-1 animate-pulse rounded-t-md bg-neutral-200"
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
        ) : hasData ? (
          <BarChart data={chartData} />
        ) : (
          <div className="flex h-52 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-neutral-200 bg-neutral-50/60 px-4 text-center">
            <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
              <TrendingUp className="size-5" />
            </span>
            <p className="text-sm font-medium text-neutral-700">
              No activity in the last 7 days
            </p>
            <p className="max-w-sm text-xs leading-relaxed text-neutral-500">
              Chart trends will appear here once orders are recorded during this
              period.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function DashboardCharts({
  charts,
  isLoading = false,
}: DashboardChartsProps) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-neutral-900">
          Analytics
        </h2>
        <p className="text-sm text-neutral-500">
          Live trends over the last 7 days.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {charts.map((chart) => (
          <ChartPanel key={chart.title} chart={chart} isLoading={isLoading} />
        ))}
      </div>
    </section>
  );
}
