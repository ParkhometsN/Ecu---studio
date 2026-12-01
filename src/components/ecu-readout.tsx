import { Activity, AlertCircle, Gauge } from "lucide-react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "./ui/card";
import { Badge } from "./ui/badge";
import { Alert, AlertTitle, AlertDescription } from "./ui/alert";
import { EngineGuidance } from "./engine-guidance";
import type { EcuReading } from "../lib/vehicle";

export function EcuReadout({ ecu }: { ecu: EcuReading }) {
  const readings = [
    { label: "Обороты двигателя", value: ecu.rpm, unit: "об/мин", pid: "0C" },
    { label: "Температура ОЖ", value: ecu.coolant, unit: "°C", pid: "05" },
    { label: "Напряжение ЭБУ", value: ecu.voltage, unit: "В", pid: "42" },
  ];
  return (
    <div className="space-y-5">
      <EngineGuidance rpm={ecu.rpm} />
      <div className="grid gap-4 md:grid-cols-3">
        {readings.map((r) => (
          <Card key={r.pid}>
            <CardHeader>
              <CardDescription>{r.label}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-medium tabular-nums">
                {r.value === null
                  ? "—"
                  : r.value.toLocaleString("ru-RU", {
                      maximumFractionDigits: 2,
                    })}
                <span className="ml-2 text-sm text-muted-foreground">
                  {r.unit}
                </span>
              </p>
              <p className="mt-3 text-xs text-muted-foreground">
                {r.value === null
                  ? "Нет данных"
                  : `OBD 01 ${r.pid} · ECU ${ecu.address}`}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gauge className="size-5" />
            Пробег по данным ЭБУ
          </CardTitle>
          <CardDescription>
            Стандартный одометр OBD · параметр A6
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-6xl font-medium tracking-tight tabular-nums">
            {ecu.odometer === null
              ? "—"
              : ecu.odometer.toLocaleString("ru-RU", {
                  maximumFractionDigits: 1,
                })}
            <span className="ml-3 text-xl text-muted-foreground">км</span>
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            {ecu.odometer === null
              ? "Нет данных: параметр не заявлен блоком или корректный ответ не получен."
              : `Прочитано из ECU ${ecu.address}. Сверьте с приборной панелью и документами.`}
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="size-5" />
            Индикатор Check Engine
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Badge variant={ecu.mil === true ? "destructive" : "secondary"}>
            {ecu.mil === null
              ? "Состояние не получено"
              : ecu.mil
                ? "Включён · требует внимания"
                : "Выключен по ответу этого ЭБУ"}
          </Badge>
        </CardContent>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        {[
          { title: "Подтверждённые коды", mode: "03", codes: ecu.stored },
          { title: "Ожидающие подтверждения", mode: "07", codes: ecu.pending },
          { title: "Постоянные коды", mode: "0A", codes: ecu.permanent },
        ].map((group) => (
          <Card key={group.mode}>
            <CardHeader>
              <CardTitle>{group.title}</CardTitle>
              <CardDescription>
                Mode {group.mode} · ECU {ecu.address}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {group.codes === null ? (
                <p className="text-sm text-muted-foreground">
                  Ответ не получен или некорректен. Отсутствие ошибок не
                  подтверждено.
                </p>
              ) : group.codes.length ? (
                <div className="flex flex-wrap gap-3">
                  {group.codes.map((code, i) => (
                    <Badge key={`${code}-${i}`} variant="destructive">
                      {code} · нужна проверка
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm">Блок ответил: 0 кодов этой категории.</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
      {ecu.warnings.length > 0 && (
        <Alert>
          <AlertCircle />
          <AlertTitle>Не все данные получены</AlertTitle>
          <AlertDescription>
            {ecu.warnings.map((w) => (
              <p key={w}>{w}</p>
            ))}
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
