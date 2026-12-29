"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/shadcnui/card";
import { cn } from "@/lib/utils";

export interface ChartPoint {
  date: string;
  count: number;
}

interface ActivityChartProps {
  title: string;
  description?: string;
  data: ChartPoint[];
  label?: string;
}

type RangeKey = "3D" | "5D" | "7D";

export const ActivityChart = ({
  title,
  description,
  data,
  label = "Events",
}: ActivityChartProps) => {
  const [range, setRange] = useState<RangeKey>("7D");

  const visibleData =
    range === "3D" ? data.slice(-3) : range === "5D" ? data.slice(-5) : data;
  const totalCount = visibleData.reduce((sum, pt) => sum + pt.count, 0);

  return (
    <Card className="vireo-glow-card flex h-full w-full flex-col justify-between rounded-2xl">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <CardTitle className="text-base">{title}</CardTitle>
            <span className="bg-primary/15 text-primary rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold">
              {totalCount} {label}
            </span>
          </div>
          {description && <CardDescription className="mt-1">{description}</CardDescription>}
        </div>

        {/* Vireo timeframe pill bar */}
        <div className="border-border bg-background/70 inline-flex items-center gap-1 self-start rounded-full border p-1 sm:self-auto">
          {(["3D", "5D", "7D"] as RangeKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setRange(key)}
              className={cn(
                "rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium transition-colors",
                range === key
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {key}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={visibleData}
              margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
            >
              <defs>
                <linearGradient id="keystackVireoArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-chart-1)" stopOpacity={0.42} />
                  <stop offset="95%" stopColor="var(--color-chart-1)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--color-border)"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ stroke: "var(--color-chart-1)", strokeWidth: 1, strokeDasharray: "4 4" }}
                contentStyle={{
                  backgroundColor: "var(--color-foreground)",
                  border: "none",
                  borderRadius: "9999px",
                  padding: "6px 14px",
                  fontSize: "12px",
                  fontWeight: 600,
                  color: "var(--color-background)",
                }}
                itemStyle={{ color: "var(--color-background)" }}
                labelStyle={{ display: "none" }}
              />
              <Area
                type="linear"
                dataKey="count"
                name={label}
                stroke="var(--color-chart-1)"
                strokeWidth={2.2}
                activeDot={{
                  r: 5,
                  fill: "var(--color-chart-1)",
                  stroke: "var(--color-background)",
                  strokeWidth: 2,
                }}
                fill="url(#keystackVireoArea)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};
