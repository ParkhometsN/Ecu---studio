import { ArrowRight, Cpu } from "lucide-react";
import { Button } from "./ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "./ui/card";
import type { ScanData } from "../lib/types";

export function SystemSummary({
  scan,
  onOpen,
}: {
  scan: ScanData | null;
  onOpen: () => void;
}) {
  const total = scan?.ecus.length ?? 0;
  const checked = scan?.ecus.filter((ecu) => ecu.address !== "—") ?? [];
  const faulty = checked.filter((ecu) => ecu.dtcs > 0).length;
  const unknown = total - checked.length;
  const percent = total ? (checked.length / total) * 100 : 0;
  return (
    <Card className="h-full min-w-0">
      <CardHeader>
        <CardTitle>Состояние систем</CardTitle>
        <CardDescription>Охват проверки · DEMO</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-5">
        <div className="flex items-center gap-4">
          <div
            className="relative flex size-24 shrink-0 items-center justify-center rounded-full"
            aria-label={`Проверено ${checked.length} из ${total} блоков`}
            style={{
              background: `conic-gradient(var(--chart-2) ${percent}%, var(--muted) ${percent}%)`,
            }}
          >
            <div className="absolute inset-2 flex flex-col items-center justify-center rounded-full bg-card">
              <span className="text-3xl font-medium tabular-nums">
                {checked.length}
              </span>
              <span className="text-xs text-muted-foreground">из {total}</span>
            </div>
          </div>
          <p
            className={`text-sm font-medium leading-relaxed ${faulty ? "text-destructive" : "text-muted-foreground"}`}
          >
            {faulty
              ? "Есть неисправности"
              : checked.length
                ? "В проверенных блоках кодов нет"
                : "Нет результатов"}
          </p>
        </div>
        <dl className="space-y-3 text-sm">
          {[
            { label: "С ошибками", count: faulty, color: "text-destructive" },
            {
              label: "Без кодов",
              count: checked.length - faulty,
              color: "text-foreground",
            },
            {
              label: "Не проверено",
              count: unknown,
              color: "text-muted-foreground",
            },
          ].map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-3"
            >
              <dt className={row.color}>{row.label}</dt>
              <dd className={`font-medium tabular-nums ${row.color}`}>
                {row.count}
              </dd>
            </div>
          ))}
        </dl>
      </CardContent>
      <CardFooter>
        <Button className="w-full" variant="outline" onClick={onOpen}>
          <Cpu />
          Открыть ЭБУ
          <ArrowRight className="ml-auto" />
        </Button>
      </CardFooter>
    </Card>
  );
}
