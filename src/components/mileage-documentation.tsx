import { useState, type FormEvent } from "react";
import { FileCheck, Gauge, ArrowRight } from "lucide-react";
import { Button } from "./ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "./ui/card";
import { Badge } from "./ui/badge";
import { Alert, AlertTitle, AlertDescription } from "./ui/alert";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { mileageRecord } from "../lib/diagnostics";
import { getMileageRecords, saveMileageRecord } from "../lib/storage";

export function MileageDocumentation() {
  const [observed, setObserved] = useState("");
  const [confirmed, setConfirmed] = useState("");
  const [evidence, setEvidence] = useState("");
  const [reason, setReason] = useState("");
  const [records, setRecords] = useState(getMileageRecords);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const delta =
    /^\d{1,7}$/.test(observed) && /^\d{1,7}$/.test(confirmed)
      ? Number(confirmed) - Number(observed)
      : null;
  const save = (event: FormEvent) => {
    event.preventDefault();
    try {
      saveMileageRecord(mileageRecord(observed, confirmed, evidence, reason));
      setRecords(getMileageRecords());
      setDone(true);
      setError("");
    } catch (e) {
      setDone(false);
      setError(e instanceof Error ? e.message : String(e));
    }
  };
  return (
    <div className="space-y-6">
      <form
        onSubmit={save}
        onChange={() => {
          setDone(false);
          setError("");
        }}
        className="space-y-6"
      >
        <div className="grid items-stretch gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="mb-2 flex items-center justify-between">
                <Gauge className="size-5 text-muted-foreground" />
                <Badge variant="secondary">Ввод вручную</Badge>
              </div>
              <CardTitle>Показание на приборной панели</CardTitle>
              <CardDescription>
                Введите текущее значение с одометра.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Label htmlFor="observed-km">Текущий пробег, км</Label>
              <Input
                id="observed-km"
                value={observed}
                onChange={(e) => setObserved(e.target.value)}
                inputMode="numeric"
                pattern="[0-9]{1,7}"
                maxLength={7}
                required
                placeholder="Например, 150000"
                className="h-16 text-2xl md:text-2xl"
              />
              <p className="text-xs leading-relaxed text-muted-foreground">
                Автомобиль не подключён. Введённое значение не считается
                прочитанным из ЭБУ.
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <div className="mb-2 flex items-center justify-between">
                <FileCheck className="size-5 text-primary" />
                <Badge variant="outline">По документам</Badge>
              </div>
              <CardTitle>Подтверждённый пробег</CardTitle>
              <CardDescription>
                Укажите значение из подтверждающего документа.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Label htmlFor="confirmed-km">Подтверждённое значение, км</Label>
              <Input
                id="confirmed-km"
                value={confirmed}
                onChange={(e) => setConfirmed(e.target.value)}
                inputMode="numeric"
                pattern="[0-9]{1,7}"
                maxLength={7}
                required
                placeholder="Например, 230000"
                className="h-16 text-2xl md:text-2xl"
              />
              <p className="text-sm text-muted-foreground" role="status">
                {delta === null
                  ? "Разница появится после ввода обоих значений"
                  : delta === 0
                    ? "Значения совпадают"
                    : `Расхождение: ${delta > 0 ? "+" : ""}${delta.toLocaleString("ru-RU")} км`}
              </p>
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Основание сверки</CardTitle>
            <CardDescription>
              Сохраним оба значения и пояснение в одном документе.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="mileage-evidence">
                  Подтверждающий документ
                </Label>
                <Input
                  id="mileage-evidence"
                  value={evidence}
                  onChange={(e) => setEvidence(e.target.value)}
                  placeholder="Заказ-наряд №123 от 29.11.2026"
                  minLength={8}
                  maxLength={500}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mileage-reason">Причина сверки</Label>
                <Input
                  id="mileage-reason"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Например, замена приборной панели"
                  minLength={8}
                  maxLength={500}
                  required
                />
              </div>
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Это демо-документ сверки. Приложение не меняет одометр или данные
              ЭБУ.
            </p>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            {done && (
              <Alert>
                <FileCheck />
                <AlertTitle>Сверка сохранена</AlertTitle>
                <AlertDescription>
                  Документ добавлен в список ниже и JSON-отчёт. Показания
                  автомобиля не менялись.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
          <CardFooter>
            <Button type="submit" disabled={done}>
              <FileCheck />
              {done ? "Сохранено" : "Сохранить сверку"}
            </Button>
          </CardFooter>
        </Card>
      </form>
      <Card>
        <CardHeader>
          <CardTitle>
            Сохранённые сверки{" "}
            <span className="ml-2 text-muted-foreground">{records.length}</span>
          </CardTitle>
          <CardDescription>
            Исходные показания и основания для сравнения.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {records.length ? (
            <div className="divide-y divide-border">
              {(showAll ? records : records.slice(0, 3)).map((r) => (
                <div key={r.id} className="space-y-2 py-4 first:pt-0">
                  <div className="flex flex-wrap items-center gap-3 font-medium tabular-nums">
                    <span>{r.observed.toLocaleString("ru-RU")} км</span>
                    <ArrowRight className="size-4 text-muted-foreground" />
                    <span>{r.confirmed.toLocaleString("ru-RU")} км</span>
                    <Badge variant="outline">Демо-документ</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {r.evidence} · {r.reason}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(r.date).toLocaleString("ru-RU")} · без записи в
                    автомобиль
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-4 text-sm text-muted-foreground">
              Сверок пока нет. Заполните значения и основание выше.
            </p>
          )}
        </CardContent>
        {records.length > 3 && (
          <CardFooter>
            <Button variant="ghost" onClick={() => setShowAll(!showAll)}>
              {showAll ? "Свернуть список" : `Показать все ${records.length}`}
            </Button>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}
