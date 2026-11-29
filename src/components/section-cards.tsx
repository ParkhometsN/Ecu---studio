import { AlertCircle, BatteryCharging, Clock3, Cpu } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ScanData } from "@/lib/types";

export function SectionCards({ scan }: { scan: ScanData | null }) {
  const active = scan?.dtcs.filter((d) => d.status === "active").length ?? 0;
  const metrics = [
    {
      label: "Обнаруженные ЭБУ",
      value: scan
        ? String(scan.ecus.filter((e) => e.address !== "—").length)
        : "—",
      unit: scan ? `из ${scan.ecus.length}` : "",
      icon: Cpu,
      status: scan ? "Подтверждён ответ ECM" : "Нет результатов сканирования",
      note: "Остальные блоки не проверены",
    },
    {
      label: "Активные DTC",
      value: scan ? String(active) : "—",
      unit: "активных",
      icon: AlertCircle,
      status: !scan
        ? "Нет результатов сканирования"
        : active
          ? "Требуется диагностика"
          : "Активных кодов нет",
      note: "Сброс кода не устраняет причину",
      danger: active > 0,
    },
    {
      label: "Напряжение",
      value: scan ? scan.voltage.toFixed(1) : "—",
      unit: "В",
      icon: BatteryCharging,
      status: "Синтетическое значение",
      note: "Параметр демонстрационного сеанса",
    },
    {
      label: "Последний скан",
      value: scan
        ? new Intl.DateTimeFormat("ru-RU", {
            hour: "2-digit",
            minute: "2-digit",
          }).format(new Date(scan.createdAt))
        : "—",
      unit: "",
      icon: Clock3,
      status: scan
        ? new Date(scan.createdAt).toLocaleDateString("ru-RU")
        : "Скан ещё не выполнен",
      note: "Время локального сохранения",
    },
  ];
  return (
    <div className="grid grid-cols-1 gap-4 @xl/main:grid-cols-2 @5xl/main:grid-cols-4">
      {metrics.map((m) => (
        <Card
          key={m.label}
          className="@container/card bg-linear-to-t from-primary/5 to-card"
        >
          <CardHeader className="gap-3">
            <CardDescription className="pr-6">{m.label}</CardDescription>
            <CardTitle
              className={`text-3xl font-semibold tabular-nums @[250px]/card:text-4xl ${m.danger ? "text-destructive" : ""}`}
            >
              {m.value}
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                {m.unit}
              </span>
            </CardTitle>
            <CardAction>
              <Badge
                variant={m.danger ? "destructive" : "outline"}
                aria-label={m.label}
              >
                <m.icon />
              </Badge>
            </CardAction>
          </CardHeader>
          <CardFooter className="mt-auto flex-col items-start gap-2 text-sm">
            <p
              className={
                m.danger ? "font-medium text-destructive" : "font-medium"
              }
            >
              {m.status}
            </p>
            <p className="text-muted-foreground">{m.note}</p>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}
