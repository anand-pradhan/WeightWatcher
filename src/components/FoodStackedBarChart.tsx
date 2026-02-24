"use client";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { format, parseISO } from "date-fns";
import { COLOR_HEX, getColorLabel } from "@/utils/colors";
import { splitBarValues, calcDayRecommendation, RECOMMENDATIONS, getCalorieTargets } from "@/utils/recommendations";
import type { DayFoodTrend, TrendMetric, RangeKey, AppSettings } from "@/types";

// Excess colors — darker/desaturated version of the base color
const EXCESS_HEX = {
  yellow: "#c8860a",
  orange: "#c0392b",
};

interface FoodStackedBarChartProps {
  data: DayFoodTrend[];
  metric: TrendMetric;
  rangeKey: RangeKey;
  settings: AppSettings | undefined;
  selectedDay?: string | null;
  onSelectDay?: (date: string | null) => void;
}

function formatAxisDate(dateStr: string, rangeKey: RangeKey): string {
  const d = parseISO(dateStr);
  if (rangeKey === "1W") return format(d, "EEE");
  if (rangeKey === "1M") return format(d, "d");
  if (rangeKey === "3M") return format(d, "MMM d");
  return format(d, "MMM 'yy");
}

function makeTooltipContent(metric: TrendMetric, settings: AppSettings | undefined) {
  const dailyTarget = settings?.daily_calorie_target ?? 2000;
  const calorieTargets = getCalorieTargets(dailyTarget);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return function TooltipContent({ active, payload }: any) {
    if (!active || !payload?.length) return null;

    const raw = payload[0]?.payload as ReturnType<typeof buildChartData>[0];
    const trend = raw._trend;
    const displayOrangeAsRed = settings?.display_orange_as_red ?? true;

    const total = metric === "calories" ? trend.totalCalories : trend.totalPortions;
    const byColor = metric === "calories" ? trend.caloriesByColor : trend.portionsByColor;
    const rec = calcDayRecommendation(trend, metric, dailyTarget);
    const unit = metric === "calories" ? "cal" : "portions";

    return (
      <div className="bg-background border rounded-xl p-3 shadow-lg text-sm min-w-[190px]">
        <p className="font-semibold text-foreground mb-2">
          {format(parseISO(trend.date), "EEEE, MMM d")}
        </p>
        <p className="text-muted-foreground mb-2">
          Total:{" "}
          <span className="text-foreground font-semibold">
            {total} {unit}
          </span>
        </p>

        {(["green", "yellow", "orange"] as const).map((c) => {
          const val = byColor[c];
          const colorRec = rec[c];
          const targetLabel = metric === "calories"
            ? `${calorieTargets[c]} cal`
            : `${Math.round(RECOMMENDATIONS[c] * 100)}% of ${total}`;
          return (
            <div key={c} className="mb-1.5">
              <div className="flex items-center gap-1.5">
                <span
                  className="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: COLOR_HEX[c] }}
                />
                <span className="text-muted-foreground">
                  {getColorLabel(c, displayOrangeAsRed)}:
                </span>
                <span className="ml-auto font-medium">
                  {val} {unit}
                  <span className="text-muted-foreground text-xs font-normal ml-1">
                    / {targetLabel}
                  </span>
                </span>
              </div>
              {colorRec.isExcess && (
                <div className="ml-4 mt-0.5 text-xs">
                  <span
                    className="font-semibold"
                    style={{ color: EXCESS_HEX[c as "yellow" | "orange"] ?? "#c0392b" }}
                  >
                    ↑ +{Math.round(colorRec.excessAmount)} {unit} over target
                  </span>
                </div>
              )}
            </div>
          );
        })}

        {total > 0 && (
          <div
            className={`mt-2 pt-2 border-t text-xs font-medium ${
              rec.isCompliant ? "text-[#27ae60]" : "text-[#d35400]"
            }`}
          >
            {rec.isCompliant
              ? "✓ Within recommendations"
              : "⚠ Exceeds recommendations"}
          </div>
        )}
      </div>
    );
  };
}

type ChartRow = {
  date: string;
  green: number;
  yellowOk: number;
  yellowExcess: number;
  orangeOk: number;
  orangeExcess: number;
  _trend: DayFoodTrend;
};

function buildChartData(data: DayFoodTrend[], metric: TrendMetric, dailyTarget: number): ChartRow[] {
  return data.map((d) => {
    const split = splitBarValues(d, metric, dailyTarget);
    return { date: d.date, ...split, _trend: d };
  });
}

function renderLegend(metric: TrendMetric, dailyTarget: number) {
  const t = getCalorieTargets(dailyTarget);
  const greenLabel  = metric === "calories" ? `Green ≤${t.green} cal`  : "Green ≤50%";
  const yellowLabel = metric === "calories" ? `Yellow ≤${t.yellow} cal` : "Yellow ≤30%";
  const orangeLabel = metric === "calories" ? `Orange ≤${t.orange} cal` : "Orange ≤20%";

  return (
    <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground pt-1">
      <span className="flex items-center gap-1">
        <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: COLOR_HEX.green }} />
        {greenLabel}
      </span>
      <span className="flex items-center gap-1">
        <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: COLOR_HEX.yellow }} />
        {yellowLabel}
      </span>
      <span className="flex items-center gap-1">
        <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: EXCESS_HEX.yellow }} />
        Yellow excess
      </span>
      <span className="flex items-center gap-1">
        <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: COLOR_HEX.orange }} />
        {orangeLabel}
      </span>
      <span className="flex items-center gap-1">
        <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: EXCESS_HEX.orange }} />
        Orange excess
      </span>
    </div>
  );
}

export function FoodStackedBarChart({
  data,
  metric,
  rangeKey,
  settings,
  selectedDay,
  onSelectDay,
}: FoodStackedBarChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
        No data in this range
      </div>
    );
  }

  const tickStep = Math.max(1, Math.floor(data.length / 7));
  const tickIndices = new Set(
    data
      .map((_, i) => i)
      .filter((i) => i % tickStep === 0 || i === data.length - 1)
  );

  const dailyTarget = settings?.daily_calorie_target ?? 2000;
  const chartData = buildChartData(data, metric, dailyTarget);

  return (
    <div className="space-y-2">
      <ResponsiveContainer width="100%" height={260}>
        <BarChart
          data={chartData}
          margin={{ top: 8, right: 8, left: -8, bottom: 0 }}
          onClick={(e) => {
            if (e?.activePayload?.[0]) {
              const date = (e.activePayload[0].payload as ChartRow).date;
              onSelectDay?.(selectedDay === date ? null : date);
            }
          }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="hsl(var(--border))"
            vertical={false}
          />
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
            tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            content={makeTooltipContent(metric, settings)}
            cursor={{ fill: "hsl(var(--muted))", opacity: 0.4 }}
          />

          {/* Green: always base color (more = better) */}
          <Bar
            dataKey="green"
            stackId="a"
            fill={COLOR_HEX.green}
            maxBarSize={40}
            cursor="pointer"
            name="Green"
          />
          {/* Yellow: within recommendation */}
          <Bar
            dataKey="yellowOk"
            stackId="a"
            fill={COLOR_HEX.yellow}
            maxBarSize={40}
            cursor="pointer"
            name="Yellow"
          />
          {/* Yellow: excess (darker) */}
          <Bar
            dataKey="yellowExcess"
            stackId="a"
            fill={EXCESS_HEX.yellow}
            maxBarSize={40}
            cursor="pointer"
            name="Yellow excess"
          />
          {/* Orange: within recommendation */}
          <Bar
            dataKey="orangeOk"
            stackId="a"
            fill={COLOR_HEX.orange}
            maxBarSize={40}
            cursor="pointer"
            name="Orange"
          />
          {/* Orange: excess (dark red) */}
          <Bar
            dataKey="orangeExcess"
            stackId="a"
            fill={EXCESS_HEX.orange}
            radius={[3, 3, 0, 0]}
            maxBarSize={40}
            cursor="pointer"
            name="Orange excess"
          />
        </BarChart>
      </ResponsiveContainer>

      {/* Custom legend */}
      {renderLegend(metric, dailyTarget)}
    </div>
  );
}
