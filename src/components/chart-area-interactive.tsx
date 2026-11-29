import { useId, useState } from "react";
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const chartConfig = {
  rpm: { label: "Обороты, об/мин", color: "var(--chart-2)" },
} satisfies ChartConfig;
const samples = [780, 820, 798, 845, 812, 830, 812].map((rpm, i) => ({
  time: `00:${String(i * 5).padStart(2, "0")}`,
  seconds: i * 5,
  rpm,
}));

// Area chart from dashboard-01. Its fixture is always explicitly labelled DEMO.
export function ChartAreaInteractive() {
  const [range, setRange] = useState("30");
  const gradient = useId().replace(/:/g, "");
  const data = samples.filter((p) => p.seconds >= 30 - Number(range));
  return (
    <Card className="@container/chart h-full min-w-0">
      <CardHeader className="gap-3">
        <CardTitle>Обороты двигателя</CardTitle>
        <CardDescription>
          Синтетический пример · DEMO · не прямой эфир
        </CardDescription>
        <CardAction>
          <ToggleGroup
            aria-label="Интервал графика"
            variant="outline"
            spacing={0}
            value={[range]}
            onValueChange={(value) => {
              if (value.length) setRange(value[0]);
            }}
          >
            <ToggleGroupItem value="30">30 сек</ToggleGroupItem>
            <ToggleGroupItem value="15">15 сек</ToggleGroupItem>
          </ToggleGroup>
        </CardAction>
      </CardHeader>
      <CardContent className="pt-4">
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-64 w-full"
        >
          <AreaChart
            accessibilityLayer
            data={data}
            margin={{ left: 12, right: 12 }}
          >
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--color-rpm)"
                  stopOpacity={0.5}
                />
                <stop
                  offset="100%"
                  stopColor="var(--color-rpm)"
                  stopOpacity={0.04}
                />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="time"
              axisLine={false}
              tickLine={false}
              tickMargin={12}
              minTickGap={20}
            />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent indicator="dot" />}
            />
            <Area
              dataKey="rpm"
              type="natural"
              fill={`url(#${gradient})`}
              stroke="var(--color-rpm)"
              strokeWidth={2}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
