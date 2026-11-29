import { Label } from "./ui/label";
import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Cpu,
  FileCheck,
  RefreshCw,
  Wrench,
} from "lucide-react";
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
import { Separator } from "./ui/separator";
import { Switch } from "./ui/switch";
import { clearStoredDemo } from "../lib/diagnostics";
import { logAction, getEvents } from "../lib/storage";
import type { ScanData } from "../lib/types";

export function FaultWorkflows({
  scan,
  onChange,
}: {
  scan: ScanData | null;
  onChange: (s: ScanData) => void;
}) {
  const [confirmed, setConfirmed] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const clear = () => {
    if (!scan || !confirmed) return;
    try {
      onChange(clearStoredDemo(scan));
      setDone(true);
      setConfirmed(false);
      setError("");
    } catch (e) {
      setError(String(e));
    }
  };
  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="mb-2 flex items-center gap-3 text-destructive">
              <Wrench />
              <Badge variant="destructive">Физическая проверка и ремонт</Badge>
            </div>
            <CardTitle>Неисправности автомобиля</CardTitle>
            <CardDescription>
              Приложение показывает код и помогает с проверками. Заменить деталь
              или устранить повреждение нужно на автомобиле.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {scan?.dtcs.length ? (
              scan.dtcs.map((d) => (
                <div
                  key={d.code}
                  className="space-y-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <Badge variant="destructive">{d.code}</Badge>
                    <span className="text-xs text-destructive">
                      {d.status === "active"
                        ? "Активная · требует внимания"
                        : "Сохранённая · нужна проверка"}
                    </span>
                  </div>
                  <p className="font-medium">{d.description}</p>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {d.code === "P0301"
                      ? "Проверьте свечу, катушку, форсунку и компрессию цилиндра. Код сам по себе не определяет неисправную деталь."
                      : "Проверьте утечки выпуска, данные датчиков кислорода и состояние катализатора. Не заменяйте детали только по коду."}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-muted-foreground">
                Кодов в выбранном демо-сеансе нет. Это не подтверждает
                исправность всех систем.
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div className="mb-2 flex items-center gap-3 text-primary">
              <RefreshCw />
              <Badge variant="secondary">Действия в приложении</Badge>
            </div>
            <CardTitle>После устранения причины</CardTitle>
            <CardDescription>
              Повторная диагностика и работа с сохранёнными кодами. Сброс кода
              не является ремонтом.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-muted-foreground">
              <li>Сохраните исходный отчёт.</li>
              <li>Устраните причину и выполните повторную проверку.</li>
              <li>
                Используйте сброс только по процедуре производителя. Он может
                сбросить готовность OBD-мониторов.
              </li>
            </ol>
            <Separator />
            <Badge variant="outline">Только демонстрация</Badge>
            <p className="text-sm leading-relaxed text-muted-foreground">
              В этом примере удаляется только сохранённый P0420. Активный P0301
              остаётся красным. На реальной машине общий сброс OBD может
              затрагивать все коды — выборочная очистка здесь не имитирует
              возможности автомобиля.
            </p>
            <div className="flex items-start gap-3">
              <Switch
                id="repair-confirmed"
                checked={confirmed}
                onCheckedChange={setConfirmed}
              />
              <Label htmlFor="repair-confirmed" className="leading-relaxed">
                Я понимаю: это демо-сценарий после условного ремонта, без команд
                машине
              </Label>
            </div>
            {done && (
              <p role="status" className="flex items-center gap-2 text-sm">
                <Check className="size-4" />
                Создан новый демо-сеанс. Исходный сохранён.
              </p>
            )}
            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
          </CardContent>
          <CardFooter>
            <Button
              variant="outline"
              disabled={
                !confirmed || !scan?.dtcs.some((d) => d.status === "stored")
              }
              onClick={clear}
            >
              Показать результат после сброса · DEMO
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

export function EcuWorkspace({
  scan,
  onScan,
  onFaults,
}: {
  scan: ScanData | null;
  onScan: () => void;
  onFaults: () => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const ecu = scan?.ecus.find((e) => e.name === selected);
  const purpose = (name: string) =>
    name.includes("ABS")
      ? "Тормозная система и антиблокировка"
      : name.includes("SRS")
        ? "Подушки безопасности и преднатяжители ремней"
        : name.includes("BCM")
          ? "Кузовная электроника, освещение и комфорт"
          : "Управление двигателем, смесью и зажиганием";
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Электронные блоки управления</CardTitle>
          <CardDescription>
            Выберите блок, чтобы увидеть его функции и доступные действия. DEMO
            — не обнаружение реального автомобиля.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          {scan?.ecus.map((e) => (
            <Button
              key={e.name}
              variant="outline"
              className={`h-auto flex-col items-stretch gap-4 whitespace-normal rounded-2xl p-5 text-left ${selected === e.name ? "border-primary bg-primary/10" : ""}`}
              onClick={() => setSelected(e.name)}
            >
              <div className="flex items-center justify-between gap-2">
                <Cpu
                  className={
                    e.dtcs ? "text-destructive" : "text-muted-foreground"
                  }
                />
                <Badge variant={e.dtcs ? "destructive" : "secondary"}>
                  {e.dtcs ? `${e.dtcs} DTC · требует внимания` : "Не проверен"}
                </Badge>
              </div>
              <span className="text-base font-medium">{e.name}</span>
              <span className="text-xs leading-relaxed text-muted-foreground">
                {purpose(e.name)}
              </span>
              <span className="flex items-center justify-between text-xs text-muted-foreground">
                {e.address !== "—"
                  ? `Ответ ${e.address} · DEMO`
                  : "Нет подтверждённого ответа"}
                <ArrowRight className="size-4" />
              </span>
            </Button>
          ))}
        </CardContent>
      </Card>
      {ecu && (
        <Card>
          <CardHeader>
            <CardTitle>{ecu.name}</CardTitle>
            <CardDescription>{purpose(ecu.name)}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {ecu.address === "—" ? (
              <Alert>
                <AlertCircle />
                <AlertTitle>Блок не проверен</AlertTitle>
                <AlertDescription>
                  Это блок из демонстрационного профиля. Нельзя считать его
                  подключённым или исправным. Нужны ответ автомобиля и
                  поддерживаемый профиль диагностики.
                </AlertDescription>
              </Alert>
            ) : (
              <>
                <div className="flex flex-wrap gap-3">
                  <Badge variant="outline">Адрес {ecu.address}</Badge>
                  <Badge variant={ecu.dtcs ? "destructive" : "secondary"}>
                    {ecu.dtcs
                      ? `${ecu.dtcs} кода неисправностей`
                      : "Кодов в демо-сеансе нет"}
                  </Badge>
                  <Badge variant="secondary">Демонстрационный ответ</Badge>
                </div>
                <p className="leading-relaxed text-muted-foreground">
                  Доступны просмотр кодов и повторный демо-скан. Кодирование,
                  адаптации и исполнительные тесты требуют проверенного профиля
                  конкретного ЭБУ.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Button variant="destructive" onClick={onFaults}>
                    <AlertCircle />
                    Открыть коды и действия
                  </Button>
                  <Button variant="outline" onClick={onScan}>
                    <RefreshCw />
                    Повторить демо-скан
                  </Button>
                </div>
              </>
            )}
            <Separator />
            <div className="flex flex-wrap gap-3">
              <Button disabled variant="outline">
                Кодирование · недоступно
              </Button>
              <Button disabled variant="outline">
                Адаптации · недоступно
              </Button>
              <Button disabled variant="outline">
                Тесты исполнительных механизмов · недоступно
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      <Alert>
        <Cpu />
        <AlertTitle>
          Все блоки — только после подтверждения совместимости
        </AlertTitle>
        <AlertDescription>
          Стандартный OBD-II не гарантирует доступ к ABS, SRS и кузовным
          системам. Непроверенные блоки показаны серым, неисправности — красным.
          Отсутствие ответа не означает отсутствие блока или его исправность.
        </AlertDescription>
      </Alert>
    </div>
  );
}

export function Logbook() {
  const [message, setMessage] = useState("");
  const [events, setEvents] = useState(getEvents);
  return (
    <Card>
      <CardHeader>
        <CardTitle>История изменений</CardTitle>
        <CardDescription>
          Отчёт сохраняет исходные сканы, повторные проверки и
          документы-основания.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="leading-relaxed text-muted-foreground">
          Удаление записей не возвращает автомобиль в исходное состояние.
          Восстановление требует исходных данных, проверенного профиля и
          конкретной сервисной процедуры.
        </p>
        <Button
          variant="outline"
          onClick={() => {
            try {
              logAction(
                "Контрольная отметка",
                "Пользователь сохранил отметку для сравнения состояния. Запись в автомобиль не выполнялась.",
              );
              setEvents(getEvents());
              setMessage("Отметка добавлена в журнал и JSON-отчёт.");
            } catch {
              setMessage("Не удалось сохранить отметку.");
            }
          }}
        >
          <FileCheck />
          Добавить контрольную отметку
        </Button>
        {message && (
          <p role="status" className="text-sm">
            {message}
          </p>
        )}
        <div className="divide-y divide-border">
          {events.slice(0, 8).map((e) => (
            <div key={e.id} className="space-y-2 py-4">
              <p className="font-medium">{e.title}</p>
              <p className="text-sm text-muted-foreground">{e.detail}</p>
              <p className="text-xs text-muted-foreground">
                {new Date(e.date).toLocaleString("ru-RU")}
              </p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
