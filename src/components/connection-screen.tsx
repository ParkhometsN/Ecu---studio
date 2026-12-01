import { EngineMonitor } from "./engine-monitor";
import { BrandLogo } from "./brand-logo";
import { AppSidebar } from "./app-sidebar";
import { SiteHeader } from "./site-header";
import { SidebarProvider, SidebarInset } from "./ui/sidebar";
import { Checkbox } from "./ui/checkbox";
import { useEffect, useState, type CSSProperties } from "react";
import { EcuReadout } from "./ecu-readout";
import { Cpu, Plug, RefreshCw, ScanLine, AlertCircle } from "lucide-react";
import { Button } from "./ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "./ui/card";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "./ui/select";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { Badge } from "./ui/badge";
import { Alert, AlertTitle, AlertDescription } from "./ui/alert";
import { Separator } from "./ui/separator";
import {
  listPorts,
  identifyVehicle,
  savedProfile,
  rememberProfile,
  type PortInfo,
  type VehicleReading,
  type VehicleProfile,
} from "../lib/vehicle";

export function ConnectionScreen({
  onDemo,
  onVehicle,
  busy,
  error,
}: {
  onDemo: () => void;
  onVehicle: (v: VehicleReading) => void;
  busy: boolean;
  error: string;
}) {
  const [ignitionReady, setIgnitionReady] = useState(false);
  const [ports, setPorts] = useState<PortInfo[]>([]);
  const [port, setPort] = useState("");
  const [baud, setBaud] = useState("38400");
  const [loading, setLoading] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [problem, setProblem] = useState("");
  const refresh = async () => {
    setLoading(true);
    setProblem("");
    try {
      const p = await listPorts();
      setPorts(p);
      setPort((prev) =>
        p.some((x) => x.path === prev) ? prev : p.length === 1 ? p[0].path : "",
      );
    } catch (e) {
      setProblem(String(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void refresh();
  }, []);
  const connect = async () => {
    if (!ignitionReady) return;
    setConnecting(true);
    setProblem("");
    try {
      onVehicle(await identifyVehicle(port, Number(baud)));
    } catch (e) {
      setProblem(String(e));
    } finally {
      setConnecting(false);
    }
  };
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6 text-foreground">
      <Card className="w-full max-w-xl">
        <CardHeader className="text-center">
          <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-2xl bg-muted">
            <Plug className="size-6 text-primary" />
          </div>
          <CardTitle className="text-2xl">Подключите автомобиль</CardTitle>
          <CardDescription className="mt-1">OBD-II · USB</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-center text-sm leading-relaxed text-muted-foreground">
            Подключите адаптер к OBD2 и компьютеру, затем выберите USB-порт.
          </p>
          <Badge variant="outline" className="mx-auto flex w-fit">
            ELM327 USB · CH340 / PIC18F25K80
          </Badge>
          {(problem || error) && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertTitle>Подключение не завершено</AlertTitle>
              <AlertDescription>{problem || error}</AlertDescription>
            </Alert>
          )}
          <div className="grid gap-4 sm:grid-cols-[1fr_150px]">
            <div className="space-y-3">
              <Label htmlFor="obd-port">USB-порт</Label>
              <div className="flex gap-2">
                <Select
                  value={port || null}
                  onValueChange={(v) => setPort(v ?? "")}
                  disabled={connecting || loading || busy}
                >
                  <SelectTrigger id="obd-port" className="w-full min-w-0">
                    <SelectValue
                      placeholder={
                        loading ? "Поиск устройств…" : "Выберите порт"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {ports.map((p) => (
                      <SelectItem value={p.path} key={p.path}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Обновить USB-порты"
                  disabled={loading || connecting || busy}
                  onClick={refresh}
                >
                  <RefreshCw className={loading ? "animate-spin" : ""} />
                </Button>
              </div>
              {!ports.length && !loading && (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  USB-порты не найдены. Проверьте подключение и обновите список.
                </p>
              )}
            </div>
            <div className="space-y-3">
              <Label htmlFor="obd-baud">Скорость адаптера</Label>
              <Select
                value={baud}
                onValueChange={(v) => v && setBaud(v)}
                disabled={connecting || busy}
              >
                <SelectTrigger id="obd-baud" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["38400", "115200", "9600"].map((b) => (
                    <SelectItem key={b} value={b}>
                      {b} бод
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-3 rounded-2xl border border-border bg-muted/40 p-4">
            <p className="font-medium">Включите зажигание</p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Положение ON, не ACC. Для чтения VIN и кодов двигатель можно
              оставить заглушённым.
            </p>
            <div className="flex items-center gap-3">
              <Checkbox
                id="ignition-ready"
                checked={ignitionReady}
                onCheckedChange={setIgnitionReady}
                disabled={connecting || busy}
              />
              <Label htmlFor="ignition-ready">Зажигание включено</Label>
            </div>
          </div>
          <Button
            className="w-full"
            size="lg"
            disabled={!port || !ignitionReady || connecting || busy || loading}
            onClick={connect}
          >
            <Plug />
            {connecting
              ? "Чтение данных автомобиля…"
              : "Подключиться к автомобилю"}
          </Button>
          {connecting && (
            <p
              role="status"
              className="text-center text-xs text-muted-foreground"
            >
              Ожидаем ответ автомобиля. Это может занять до трёх минут.
            </p>
          )}
          <p className="text-center text-xs leading-relaxed text-muted-foreground">
            Читаем VIN, параметры и ошибки. При первом подключении подтвердите
            профиль автомобиля.
          </p>
          <Separator />
        </CardContent>
        <CardFooter className="flex-col gap-3">
          <Button
            variant="secondary"
            className="w-full"
            size="lg"
            onClick={onDemo}
            disabled={connecting || busy}
          >
            <ScanLine />
            {busy ? "Подготавливаем демо…" : "Войти в демо-режим"}
          </Button>
          <p className="text-xs text-muted-foreground">
            Знакомство с приложением без автомобиля
          </p>
        </CardFooter>
      </Card>
    </main>
  );
}

export function VehicleWorkspace({
  reading: initialReading,
  onExit,
}: {
  reading: VehicleReading;
  onExit: () => void;
}) {
  const [reading, setReading] = useState(initialReading);
  const [refreshing, setRefreshing] = useState(false);
  const [monitorBusy, setMonitorBusy] = useState(false);
  const [refreshError, setRefreshError] = useState("");
  const [profile, setProfile] = useState<VehicleProfile | null>(() =>
    savedProfile(reading.vin),
  );
  const [selected, setSelected] = useState<string | null>(
    initialReading.responders[0] ?? null,
  );
  const [name, setName] = useState("");
  const [year, setYear] = useState("");
  const [engine, setEngine] = useState("");
  const [error, setError] = useState("");
  const save = () => {
    if (
      !reading.vin ||
      !name.trim() ||
      !/^\d{4}$/.test(year) ||
      !engine.trim()
    ) {
      setError(
        "Заполните модель, четырёхзначный год и двигатель по документам автомобиля.",
      );
      return;
    }
    try {
      const p = { name: name.trim(), year, engine: engine.trim() };
      rememberProfile(reading.vin, p);
      setProfile(p);
      setError("");
    } catch {
      setError("Не удалось сохранить профиль на этом устройстве.");
    }
  };
  const refresh = async () => {
    if (monitorBusy || refreshing) return;
    setRefreshing(true);
    setRefreshError("");
    try {
      const next = await identifyVehicle(reading.port, reading.baud);
      setReading(next);
      setSelected(next.responders[0] ?? null);
      setProfile(savedProfile(next.vin));
    } catch (e) {
      setRefreshError(String(e));
    } finally {
      setRefreshing(false);
    }
  };
  const currentEcu = reading.ecus.find((e) => e.address === selected);
  const exportReading = () => {
    const url = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            { ...reading, profile, source: "vehicle-read-only" },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "ecu-studio-vehicle-snapshot.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const [section, setSection] = useState("Автомобиль");
  const navigate = (title: string) => {
    setSection(title);
    document
      .getElementById(
        title === "Автомобиль"
          ? "vehicle-overview"
          : title === "Ответившие ЭБУ"
            ? "vehicle-ecus"
            : "vehicle-parameters",
      )
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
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
        demo={false}
        vehicle={profile?.name ?? "Автомобиль OBD-II"}
        selected={section}
        onNavigate={navigate}
        onExit={onExit}
        onScan={refresh}
        busy={refreshing || monitorBusy}
        groups={[
          {
            name: "Диагностика",
            items: [
              {
                title: "Автомобиль",
                icon: (
                  <BrandLogo
                    name={profile?.name ?? "Автомобиль"}
                    className="size-4"
                  />
                ),
              },
              { title: "Ответившие ЭБУ", icon: <Cpu /> },
              { title: "Параметры и коды", icon: <ScanLine /> },
            ],
          },
        ]}
      />
      <SidebarInset className="min-w-0 border border-border">
        <SiteHeader title={section} demo={false} />
        <div
          id="vehicle-overview"
          className="@container/main mx-auto w-full max-w-[1600px] space-y-6 px-4 py-6 lg:px-6"
        >
          <Alert>
            <Plug />
            <AlertTitle>Зажигание должно быть включено</AlertTitle>
            <AlertDescription>
              Перед повторным чтением проверьте положение ON. Для VIN и кодов
              запуск двигателя не требуется. При проверке параметров работающего
              двигателя запустите его на открытом воздухе, автомобиль должен
              стоять на месте.
            </AlertDescription>
          </Alert>
          <div>
            <p className="mb-3 text-sm text-muted-foreground">
              Реальный ответ автомобиля ·{" "}
              {new Date(reading.capturedAt).toLocaleTimeString("ru-RU")}
            </p>
            <h1 className="text-3xl font-semibold">
              {profile ? profile.name : "Автомобиль ответил"}
            </h1>
            <p className="mt-3 text-muted-foreground">
              {profile
                ? `${profile.year} · ${profile.engine} · профиль выбран по VIN`
                : "Базовый профиль OBD-II. Точная модель и комплектация ещё не подтверждены."}
            </p>
          </div>
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-4">
                <CardTitle>Идентификация автомобиля</CardTitle>
                <BrandLogo name={profile?.name ?? "Автомобиль"} />
              </div>
              <CardDescription>
                Результат последней проверки, не постоянный мониторинг
                соединения
              </CardDescription>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-5 md:grid-cols-2">
                {[
                  ["VIN", reading.vin ?? "Не получен"],
                  ["Адаптер", reading.adapter],
                  ["Протокол", reading.protocol],
                  [
                    "Конфигурация",
                    profile
                      ? "Сохранённая привязка VIN · базовое чтение"
                      : "Универсальный OBD-II · базовое чтение",
                  ],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt className="text-sm text-muted-foreground">{k}</dt>
                    <dd className="mt-2 break-all">{v}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
            <CardFooter>
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  onClick={refresh}
                  disabled={refreshing || monitorBusy}
                >
                  <RefreshCw className={refreshing ? "animate-spin" : ""} />
                  {refreshing ? "Чтение…" : "Обновить показания"}
                </Button>
                <Button
                  variant="outline"
                  onClick={exportReading}
                  disabled={refreshing || monitorBusy}
                >
                  Экспортировать снимок JSON
                </Button>
              </div>
            </CardFooter>
          </Card>
          {!profile && reading.vin && (
            <Card>
              <CardHeader>
                <CardTitle>Подтвердите профиль один раз</CardTitle>
                <CardDescription>
                  При следующем подключении этого VIN выберем его автоматически.
                  Профиль не добавляет неподдерживаемые функции ЭБУ.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="vehicle-name">Марка и модель</Label>
                  <Input
                    id="vehicle-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nissan Almera G15"
                    maxLength={80}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="vehicle-year">Год</Label>
                  <Input
                    id="vehicle-year"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    placeholder="2018"
                    inputMode="numeric"
                    maxLength={4}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="vehicle-engine">Двигатель</Label>
                  <Input
                    id="vehicle-engine"
                    value={engine}
                    onChange={(e) => setEngine(e.target.value)}
                    placeholder="K4M 1.6"
                    maxLength={80}
                  />
                </div>
                {error && (
                  <p role="alert" className="text-destructive md:col-span-3">
                    {error}
                  </p>
                )}
              </CardContent>
              <CardFooter>
                <Button onClick={save}>
                  <BrandLogo name={name || "Автомобиль"} className="size-4" />
                  Подтвердить и запомнить
                </Button>
              </CardFooter>
            </Card>
          )}
          <Card id="vehicle-ecus" className="scroll-mt-6">
            <CardHeader>
              <CardTitle>Ответившие OBD-блоки</CardTitle>
              <CardDescription>
                Адрес получен от автомобиля. Назначение блока не определяется по
                одному адресу.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {reading.responders.map((id) => (
                <Button
                  className="h-auto w-full justify-between py-4"
                  variant={selected === id ? "secondary" : "outline"}
                  key={id}
                  disabled={monitorBusy || refreshing}
                  onClick={() => setSelected(id)}
                >
                  <span className="flex items-center gap-3">
                    <Cpu />
                    OBD ECU · {id}
                  </span>
                  <Badge variant="outline">Ответ подтверждён</Badge>
                </Button>
              ))}
            </CardContent>
          </Card>
          {refreshError && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertTitle>Обновление не выполнено</AlertTitle>
              <AlertDescription>
                {refreshError} Показаны данные предыдущей проверки от{" "}
                {new Date(reading.capturedAt).toLocaleString("ru-RU")}.
              </AlertDescription>
            </Alert>
          )}
          {refreshing && (
            <p role="status" className="text-sm text-muted-foreground">
              Читаем автомобиль. Пока отображается предыдущий снимок.
            </p>
          )}
          <Card>
            <CardHeader><CardTitle>Питание автомобиля</CardTitle><CardDescription>Напряжение на входе ELM327 · AT RV</CardDescription></CardHeader>
            <CardContent><p className="text-4xl tabular-nums">{reading.adapter_voltage === null ? "—" : reading.adapter_voltage.toLocaleString("ru-RU", { maximumFractionDigits: 1 })} <span className="text-lg text-muted-foreground">В</span></p>
              <p className="mt-3 text-sm text-muted-foreground">{reading.adapter_voltage === null ? "Адаптер не вернул корректное измерение. " : ""}Это измерение адаптера, а не процент заряда или проверка ёмкости аккумулятора. Точность зависит от адаптера; при сомнениях сверьте мультиметром. Время снимка указано выше.</p>
            </CardContent>
          </Card>
          {selected && <EngineMonitor key={selected} reading={reading} address={selected} disabled={refreshing} onBusy={setMonitorBusy} />}
          <div id="vehicle-parameters" className="scroll-mt-6">
            {currentEcu ? (
              <EcuReadout ecu={currentEcu} />
            ) : (
              <p className="text-muted-foreground">
                Нет параметров: выберите ответивший блок.
              </p>
            )}
          </div>
          <Alert>
            <AlertCircle />
            <AlertTitle>Охват диагностики ограничен</AlertTitle>
            <AlertDescription>
              {reading.warnings.map((w) => (
                <p key={w}>{w}</p>
              ))}
            </AlertDescription>
          </Alert>
          <p className="text-xs text-muted-foreground">
            ECU Studio · 0.3.2 · реальные данные не смешиваются с демо
          </p>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
