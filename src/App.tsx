import { AppSidebar } from "./components/app-sidebar";
import { SiteHeader } from "./components/site-header";
import { SectionCards } from "./components/section-cards";
import { ChartAreaInteractive } from "./components/chart-area-interactive";
import { SidebarProvider, SidebarInset } from "./components/ui/sidebar";
import type { CSSProperties } from "react";
import { useState, type ReactNode } from "react";
import {
  Activity,
  AlertCircle,
  ArrowDownToLine,
  ArrowRight,
  BatteryCharging,
  Bot,
  CarFront,
  Cpu,
  Gauge,
  History,
  LayoutDashboard,
  Plug,
  ScanLine,
  Search,
  Settings,
  Wrench,
  BookOpen,
} from "lucide-react";
import { Button } from "./components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "./components/ui/card";
import { Badge } from "./components/ui/badge";
import { Alert, AlertTitle, AlertDescription } from "./components/ui/alert";
import { Input } from "./components/ui/input";
import { Separator } from "./components/ui/separator";
import { makeDemoScan } from "./lib/demo";
import {
  getScans,
  getEvents,
  saveScan,
  exportJson,
  exportCsv,
  logAction,
} from "./lib/storage";
import type { Section, ScanData } from "./lib/types";
import {
  ConnectionScreen,
  VehicleWorkspace,
} from "./components/connection-screen";
import {
  FaultWorkflows,
  EcuWorkspace,
  MileageDocumentation,
  Learning,
  Logbook,
} from "./components/diagnostic-workflows";
import type { VehicleReading } from "./lib/vehicle";

const groups = [
  {
    name: "Рабочее место",
    items: [
      { title: "Обзор", icon: LayoutDashboard },
      { title: "Подключение", icon: Plug },
    ],
  },
  {
    name: "Диагностика",
    items: [
      { title: "Обнаруженные ЭБУ", icon: Cpu },
      { title: "Ошибки DTC", icon: AlertCircle },
      { title: "Поток данных", icon: Activity },
    ],
  },
  {
    name: "Автомобиль",
    items: [
      { title: "Конфигурация", icon: CarFront },
      { title: "Сервисные операции", icon: Wrench },
      { title: "Пробег", icon: Gauge },
    ],
  },
  {
    name: "Данные",
    items: [
      { title: "История диагностики", icon: History },
      { title: "AI ассистент", icon: Bot },
      { title: "Отчёты", icon: ArrowDownToLine },
      { title: "Обучение", icon: BookOpen },
      { title: "Настройки", icon: Settings },
    ],
  },
];
const date = (s: string) =>
  new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(s));
const descriptions: Partial<Record<Section, string>> = {
  Обзор: "Состояние систем и результаты последней диагностики.",
  Подключение: "Подключение автомобиля и диагностического адаптера.",
  "Обнаруженные ЭБУ":
    "Ответившие системы и доступность диагностических блоков.",
  "Ошибки DTC": "Коды неисправностей последнего сохранённого сеанса.",
  "Поток данных": "Параметры двигателя и источники показаний.",
  "История диагностики": "Сохранённые сеансы на этом устройстве.",
  Отчёты: "Экспорт результатов диагностики.",
  Пробег: "Текущее показание и подтверждённое значение.",
};
function Panel({
  title,
  description,
  children,
  action,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-4">
          <CardTitle>{title}</CardTitle>
          {action}
        </div>
        {description && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
function Empty({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center gap-3 text-center">
      <ScanLine className="size-7 text-muted-foreground" />
      <p className="font-medium">{title}</p>
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
        {detail}
      </p>
    </div>
  );
}
function Metric({
  label,
  value,
  unit,
  note,
  icon: Icon,
  danger = false,
}: {
  label: string;
  value: string;
  unit?: string;
  note: string;
  icon: typeof Activity;
  danger?: boolean;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2 text-muted-foreground">
          <CardDescription>{label}</CardDescription>
          <Icon className="size-4" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-wrap items-baseline gap-2">
          <span
            className={`text-2xl font-medium tracking-tight tabular-nums ${danger ? "text-destructive" : ""}`}
          >
            {value}
          </span>
          <span className="text-sm text-muted-foreground">{unit}</span>
        </div>
      </CardContent>
      <CardFooter>
        <p className="text-xs leading-relaxed text-muted-foreground">{note}</p>
      </CardFooter>
    </Card>
  );
}
function EcuList({ scan }: { scan: ScanData | null }) {
  if (!scan)
    return (
      <Empty
        title="Системы ещё не проверены"
        detail="Демо-скан создаст пример ответа. Реальное обнаружение ЭБУ пока недоступно."
      />
    );
  return (
    <div className="divide-y divide-border">
      {scan.ecus.map((e) => (
        <div
          key={e.name}
          className="flex items-center gap-3 py-4 first:pt-0 last:pb-0"
        >
          <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-muted">
            <Cpu className="size-5 text-muted-foreground" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-medium">{e.name}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {e.address === "—"
                ? "Совместимость не проверена"
                : `Адрес ${e.address} · синтетический ответ`}
            </p>
          </div>
          <span className="hidden text-xs text-muted-foreground sm:block">
            {e.status}
          </span>
          <Badge variant={e.dtcs ? "destructive" : "secondary"}>
            {e.dtcs ? `${e.dtcs} DTC` : "Не проверено"}
          </Badge>
        </div>
      ))}
    </div>
  );
}
function DtcList({ scan }: { scan: ScanData | null }) {
  return scan ? (
    <div className="divide-y divide-border">
      {scan.dtcs.map((d) => (
        <div
          key={d.code}
          className="flex flex-wrap items-start gap-4 py-5 first:pt-0 last:pb-0"
        >
          <Badge variant="outline">{d.code}</Badge>
          <div className="min-w-0 flex-1">
            <p className="leading-relaxed">{d.description}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              Двигатель · ECM · Demo Mode
            </p>
          </div>
          <Badge variant={d.status === "active" ? "destructive" : "secondary"}>
            {d.status === "active" ? "Активная" : "Сохранённая"}
          </Badge>
        </div>
      ))}
    </div>
  ) : (
    <Empty
      title="Нет результатов"
      detail="Запустите демо-скан для просмотра синтетических кодов."
    />
  );
}
export default function App() {
  const [mode, setMode] = useState<"gate" | "demo" | "vehicle">("gate");
  const [vehicle, setVehicle] = useState<VehicleReading | null>(null);
  const [section, setSection] = useState<Section>("Обзор");
  const [scan, setScan] = useState<ScanData | null>(
    () => getScans()[0] ?? null,
  );
  const [scans, setScans] = useState(getScans);
  const [events, setEvents] = useState(getEvents);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const navigate = (value: string) => {
    setSection(value as Section);
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const endSession = () => {
    setMode("gate");
    setVehicle(null);
    setError("");
  };
  const updateDemo = (next: ScanData) => {
    saveScan(next);
    logAction(
      "Демо: показан результат после сброса",
      "Сохранённый код убран из нового DEMO-сеанса. Исходный сеанс сохранён, команды автомобилю не отправлялись.",
    );
    setScan(next);
    setScans(getScans());
    setEvents(getEvents());
  };
  const run = () => {
    setBusy(true);
    setError("");
    window.setTimeout(() => {
      try {
        const next = makeDemoScan();
        saveScan(next);
        setScan(next);
        setScans(getScans());
        setEvents(getEvents());
        setSection("Обзор");
        setMode("demo");
        window.scrollTo({ top: 0, behavior: "instant" });
      } catch {
        setError(
          "Не удалось сохранить сеанс. Проверьте доступность локального хранилища.",
        );
      } finally {
        setBusy(false);
      }
    }, 650);
  };
  const scanAction = (
    <Button onClick={run} disabled={busy} size="lg">
      <ScanLine />
      {busy ? "Сканирование…" : "Демо-скан"}
      <Badge variant="secondary">DEMO</Badge>
    </Button>
  );
  if (mode === "gate")
    return (
      <ConnectionScreen
        onDemo={run}
        busy={busy}
        error={error}
        onVehicle={(v) => {
          setVehicle(v);
          setMode("vehicle");
        }}
      />
    );
  if (mode === "vehicle" && vehicle)
    return <VehicleWorkspace reading={vehicle} onExit={endSession} />;
  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "17rem",
          "--header-height": "4rem",
        } as CSSProperties
      }
    >
      <AppSidebar
        groups={groups.map((g) => ({
          ...g,
          items: g.items.map((i) => ({
            title: i.title,
            icon: <i.icon />,
            count: i.title === "Ошибки DTC" ? scan?.dtcs.length : undefined,
          })),
        }))}
        selected={section}
        onNavigate={navigate}
        onExit={endSession}
        onScan={run}
        busy={busy}
      />
      <SidebarInset className="min-w-0 border border-border">
        <SiteHeader
          title={section}
          action={
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("Обучение")}
            >
              <BookOpen />
              Обучение
            </Button>
          }
        />
        <div className="@container/main mx-auto w-full max-w-[1600px] space-y-6 px-4 py-6 lg:px-6">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="mb-3 text-xs tracking-widest text-muted-foreground">
                NISSAN ALMERA G15 / K4M 1.6
              </p>
              <h1 className="text-3xl font-semibold tracking-tight">
                {section === "Обзор" ? "Обзор автомобиля" : section}
              </h1>
              <p className="mt-3 text-sm text-muted-foreground">
                {descriptions[section] ??
                  "Диагностическое рабочее пространство автомобиля."}
              </p>
            </div>
            {scanAction}
          </div>
          {error && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertTitle>Ошибка сохранения</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <Alert>
            <AlertCircle />
            <AlertTitle>
              {scan ? "Демонстрационные данные" : "Автомобиль не подключён"}
            </AlertTitle>
            <AlertDescription>
              {scan
                ? "Демо-режим: показания синтетические, команды автомобилю не отправляются."
                : "Запустите демо-режим, чтобы изучить интерфейс. Реальный транспорт ещё не подключён."}
            </AlertDescription>
          </Alert>
          {section === "Обзор" && (
            <>
              <SectionCards scan={scan} />
              {scan && <ChartAreaInteractive />}
              <Card>
                <CardContent className="flex flex-wrap items-center justify-between gap-6">
                  <div className="flex items-center gap-5">
                    <div className="flex size-16 items-center justify-center rounded-2xl bg-muted">
                      <CarFront className="size-9 text-muted-foreground" />
                    </div>
                    <div>
                      <div className="flex items-center gap-3">
                        <h2 className="text-xl font-medium">Nissan Almera</h2>
                        <Badge variant="outline">Профиль</Badge>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">
                        2018 · K4M 1.6 · Российская версия
                      </p>
                      <p className="mt-3 text-xs text-muted-foreground">
                        {scan
                          ? `Демо-сеанс ${scan.id.slice(0, 8)} · ${date(scan.createdAt)}`
                          : "VIN недоступен · нет соединения"}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => navigate("Подключение")}
                  >
                    <Plug />
                    Подключение
                  </Button>
                </CardContent>
              </Card>
              <div>
                <Panel
                  title="Состояние систем"
                  description="Результаты проверки, без оценки здоровья"
                >
                  {scan ? (
                    <>
                      <div className="flex items-center gap-6 py-6">
                        <div
                          className="relative size-28 shrink-0 rounded-full"
                          style={{
                            background:
                              "conic-gradient(var(--chart-2) 0% 25%, var(--muted) 25% 100%)",
                          }}
                        >
                          <div className="absolute inset-3 flex flex-col items-center justify-center rounded-full bg-card">
                            <span className="text-3xl">1</span>
                            <span className="text-xs text-muted-foreground">
                              из 4 блоков
                            </span>
                          </div>
                        </div>
                        <div>
                          <p className="font-medium text-destructive">
                            Есть неисправности
                          </p>
                          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                            1 блок проверен
                            <br />3 блока не проверены
                          </p>
                        </div>
                      </div>
                      <Separator />
                      <div className="mt-5 flex flex-wrap gap-3">
                        <Badge variant="secondary">Без ошибок: 0</Badge>
                        <Badge variant="destructive">С ошибками: 1</Badge>
                        <Badge variant="outline">Не проверено: 3</Badge>
                      </div>
                    </>
                  ) : (
                    <Empty
                      title="Нет результатов"
                      detail="Проверка систем ещё не выполнялась."
                    />
                  )}
                </Panel>
              </div>
              <Panel
                title="Системы автомобиля"
                description="Совместимость с реальным автомобилем не подтверждена"
                action={
                  <Button
                    variant="ghost"
                    onClick={() => navigate("Обнаруженные ЭБУ")}
                  >
                    Все ЭБУ
                    <ArrowRight />
                  </Button>
                }
              >
                <EcuList scan={scan} />
              </Panel>
              <div className="grid gap-5 md:grid-cols-2">
                <Panel
                  title="Последние события"
                  description="Журнал этого устройства"
                >
                  {events.length ? (
                    events.slice(0, 3).map((e) => (
                      <div
                        className="border-b border-border py-3 last:border-0"
                        key={e.id}
                      >
                        <p>{e.title}</p>
                        <p className="mt-2 text-xs text-muted-foreground">
                          {e.detail} · {date(e.date)}
                        </p>
                      </div>
                    ))
                  ) : (
                    <Empty
                      title="История пуста"
                      detail="События появятся после сканирования."
                    />
                  )}
                </Panel>
                <Panel
                  title="Разбор неисправностей"
                  description="Справка и подготовка к диагностике"
                >
                  <p className="mb-6 leading-relaxed text-muted-foreground">
                    Просмотрите найденные коды и общие шаги проверки.
                    AI-провайдер ещё не подключён.
                  </p>
                  <Button
                    className="w-full"
                    onClick={() => navigate("AI ассистент")}
                  >
                    <Bot />
                    Открыть ассистента
                  </Button>
                </Panel>
              </div>
            </>
          )}
          {section === "Подключение" && (
            <Panel
              title="Сеанс демонстрации"
              description="Автомобиль не подключён"
            >
              <div className="space-y-6">
                <p className="leading-relaxed text-muted-foreground">
                  Вы изучаете приложение на синтетических данных Nissan Almera.
                  Для проверки реального автомобиля завершите демо, подключите
                  ELM327 USB и выберите порт.
                </p>
                <div className="flex gap-3">
                  <Button onClick={endSession}>
                    <Plug />
                    Перейти к подключению автомобиля
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => navigate("Обучение")}
                  >
                    <BookOpen />
                    Как пользоваться
                  </Button>
                </div>
              </div>
            </Panel>
          )}
          {section === "Обнаруженные ЭБУ" && (
            <EcuWorkspace
              scan={scan}
              onScan={run}
              onFaults={() => navigate("Ошибки DTC")}
            />
          )}
          {section === "Ошибки DTC" && (
            <FaultWorkflows scan={scan} onChange={updateDemo} />
          )}
          {section === "Поток данных" && (
            <div className="grid gap-5 md:grid-cols-3">
              <Metric
                icon={Activity}
                label="Обороты двигателя"
                value={scan ? String(scan.rpm) : "—"}
                unit="об/мин"
                note="Demo Mode · снимок параметра"
              />
              <Metric
                icon={BatteryCharging}
                label="Напряжение"
                value={scan ? String(scan.voltage) : "—"}
                unit="В"
                note="Demo Mode · снимок параметра"
              />
              <Metric
                icon={Gauge}
                label="Температура ОЖ"
                value={scan ? String(scan.coolant) : "—"}
                unit="°C"
                note="Demo Mode · снимок параметра"
              />
            </div>
          )}
          {section === "Конфигурация" && (
            <Panel
              title="Профиль Nissan Almera G15"
              description="nissan/almera-g15/2018/k4m"
            >
              <dl className="grid gap-6 md:grid-cols-3">
                {[
                  ["Год", "2018"],
                  ["Двигатель", "K4M · 1.6 · бензин"],
                  ["Рынок", "Россия"],
                  ["VIN", "Не получен"],
                  ["Совместимость", "Не проверена"],
                  ["Протоколы", "Требуют проверки"],
                ].map(([a, b]) => (
                  <div key={a}>
                    <dt className="text-sm text-muted-foreground">{a}</dt>
                    <dd className="mt-2 font-medium">{b}</dd>
                  </div>
                ))}
              </dl>
            </Panel>
          )}
          {section === "Сервисные операции" && (
            <Panel
              title="Сервисные операции"
              description="Доступность зависит от блока и проверенного профиля"
            >
              <div className="space-y-6">
                <p className="leading-relaxed text-muted-foreground">
                  В демо-режиме доступен сценарий работы с сохранёнными кодами
                  после ремонта. Реальные кодирование, адаптации и запись в ЭБУ
                  пока не реализованы.
                </p>
                <Button onClick={() => navigate("Ошибки DTC")}>
                  <Wrench />
                  Открыть действия с кодами · DEMO
                </Button>
              </div>
            </Panel>
          )}
          {section === "Пробег" && <MileageDocumentation />}
          {section === "История диагностики" && (
            <Panel
              title="Диагностические сеансы"
              description={`${scans.length} сохранено локально`}
            >
              <div className="relative mb-6 max-w-sm">
                <Search className="absolute left-3 top-2 size-4 text-muted-foreground" />
                <Input
                  className="pl-9"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Поиск по ID, дате или коду"
                />
              </div>
              <div className="divide-y divide-border">
                {scans
                  .filter((s) =>
                    `${s.id} ${date(s.createdAt)} ${s.dtcs.map((d) => d.code).join(" ")}`
                      .toLowerCase()
                      .includes(query.toLowerCase()),
                  )
                  .map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-4"
                    >
                      <div>
                        <p>{date(s.createdAt)}</p>
                        <p className="mt-2 text-xs text-muted-foreground">
                          {s.id.slice(0, 8)} · {s.dtcs.length} кода
                        </p>
                      </div>
                      <Badge variant="secondary">DEMO</Badge>
                    </div>
                  ))}
              </div>
              {!scans.length && (
                <Empty
                  title="История пуста"
                  detail="Здесь сохраняются выполненные демо-сканы."
                />
              )}
            </Panel>
          )}
          {section === "AI ассистент" && (
            <Panel
              title="Диагностический ассистент"
              description="Локальная справка · AI-провайдер не подключён"
            >
              <DtcList scan={scan} />
              <Separator className="my-6" />
              <p className="leading-relaxed text-muted-foreground">
                Код неисправности требует проверки: изучите freeze-frame,
                текущие параметры и фактическое состояние автомобиля. Это общая
                рекомендация, а не подтверждённый диагноз.
              </p>
            </Panel>
          )}
          {section === "Отчёты" && (
            <>
              <div className="grid gap-6 md:grid-cols-2">
                {[
                  {
                    title: "JSON",
                    description: "Полные данные сеансов и журнал событий.",
                    action: exportJson,
                  },
                  {
                    title: "CSV",
                    description: "Таблица кодов неисправностей для анализа.",
                    action: exportCsv,
                  },
                ].map((r) => (
                  <Card key={r.title}>
                    <CardHeader>
                      <CardTitle>Экспорт {r.title}</CardTitle>
                      <CardDescription>{r.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ArrowDownToLine className="my-6 size-10 text-muted-foreground" />
                    </CardContent>
                    <CardFooter>
                      <Button className="w-full" onClick={r.action}>
                        Скачать {r.title}
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
              <Logbook />
            </>
          )}
          {section === "Обучение" && <Learning onNavigate={navigate} />}
          {section === "Настройки" && (
            <Panel
              title="Настройки приложения"
              description="Локальная версия ECU Studio"
            >
              <div className="divide-y divide-border">
                {[
                  ["Оформление", "Rhea · Neutral · Blue"],
                  ["Шрифт", "Inter"],
                  ["Режим", "Только чтение"],
                  ["Хранилище", "На этом устройстве"],
                  ["Сборка", "0.3.0 · dashboard-01"],
                ].map(([a, b]) => (
                  <div key={a} className="flex justify-between gap-5 py-4">
                    <span className="text-muted-foreground">{a}</span>
                    <span>{b}</span>
                  </div>
                ))}
              </div>
            </Panel>
          )}
          <footer className="flex flex-wrap justify-between gap-3 border-t border-border pt-5 text-xs text-muted-foreground">
            <span>ECU Studio · 0.3.0</span>
            <span>
              Данные локальны · совместимость с автомобилем не проверена
            </span>
          </footer>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
