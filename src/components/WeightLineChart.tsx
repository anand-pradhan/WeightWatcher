"use client";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { format, parseISO } from "date-fns";
import type { WeightEntry } from "@/types";
import type { WeightUnit } from "@/types";
import { displayWeightValue } from "@/utils/weight";
import type { RangeKey } from "@/types";

interface WeightLineChartProps {
  entries: WeightEntry[];
  unit: WeightUnit;
  rangeKey: RangeKey;
}

function computeMovingAverage(
  entries: WeightEntry[],
  window: number
): { date: string; avg: number }[] {
  return entries.map((_, i) => {
    const slice = entries.slice(Math.max(0, i - window + 1), i + 1);
    const avg = slice.reduce((s, e) => s + e.weight_kg, 0) / slice.length;
    return { date: entries[i].date, avg };
  });
}

function formatAxisDate(dateStr: string, rangeKey: RangeKey): string {
  const d = parseISO(dateStr);
  if (rangeKey === "1W") return format(d, "EEE");
  if (rangeKey === "1M") return format(d, "MMM d");
  if (rangeKey === "3M") return format(d, "MMM d");
  return format(d, "MMM 'yy");
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  return (
    <div className="bg-background border rounded-xl p-3 shadow-lg text-sm">
      <p className="font-semibold text-foreground">
        {format(parseISO(d.date), "MMM d, yyyy")}
      </p>
      <p className="text-muted-foreground">
        Weight:{" "}
        <span className="text-foreground font-medium">{d.displayWeight}</span>
      </p>
      {d.avg != null && (
        <p className="text-muted-foreground">
          7-day avg:{" "}
          <span className="text-foreground font-medium">{d.displayAvg}</span>
        </p>
      )}
    </div>
  );
}

export function WeightLineChart({
  entries,
  unit,
  rangeKey,
}: WeightLineChartProps) {
  if (entries.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
        No data in this range
      </div>
    );
  }

  const avgData = computeMovingAverage(entries, 7);
  const avgMap = new Map(avgData.map((d) => [d.date, d.avg]));

  const data = entries.map((e) => ({
    date: e.date,
    weight: displayWeightValue(e.weight_kg, unit),
    displayWeight: `${displayWeightValue(e.weight_kg, unit)} ${unit}`,
    avg: avgMap.get(e.date) ? displayWeightValue(avgMap.get(e.date)!, unit) : null,
    displayAvg: avgMap.get(e.date)
      ? `${displayWeightValue(avgMap.get(e.date)!, unit)} ${unit}`
      : null,
  }));

  const weights = entries.map((e) => displayWeightValue(e.weight_kg, unit));
  const minW = Math.min(...weights);
  const maxW = Math.max(...weights);
  const padding = (maxW - minW) * 0.1 || 1;
  const domainMin = Math.floor(minW - padding);
  const domainMax = Math.ceil(maxW + padding);

  // Thin out X axis labels
  const tickStep = Math.max(1, Math.floor(entries.length / 6));
  const tickIndices = new Set(
    entries
      .map((_, i) => i)
      .filter((i) => i % tickStep === 0 || i === entries.length - 1)
  );

  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
        <XAxis
          dataKey="date"
          tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v, i) =>
            tickIndices.has(i) ? formatAxisDate(v, rangeKey) : ""
          }
        />
        <YAxis
          domain={[domainMin, domainMax]}
          tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => `${v}`}
        />
        <Tooltip content={<CustomTooltip />} />
        {/* 7-day moving average */}
        {entries.length > 3 && (
          <Line
            dataKey="avg"
            stroke="hsl(var(--muted-foreground))"
            strokeWidth={1.5}
            strokeDasharray="4 3"
            dot={false}
            activeDot={false}
            name="avg"
          />
        )}
        <Line
          dataKey="weight"
          stroke="hsl(var(--primary))"
          strokeWidth={2.5}
          dot={{ r: 3, fill: "hsl(var(--primary))", strokeWidth: 0 }}
          activeDot={{ r: 5, fill: "hsl(var(--primary))" }}
          name="weight"
          connectNulls
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
