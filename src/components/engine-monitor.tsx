import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Play, Square } from "lucide-react";
import { identifyVehicle, type VehicleReading } from "../lib/vehicle";
import { engineState } from "../lib/engine-monitor";
import { Button } from "./ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "./ui/card";

export function EngineMonitor({ reading, address, disabled, onBusy }: {
  reading: VehicleReading; address: string; disabled: boolean; onBusy: (busy: boolean) => void;
}) {
  const [active, setActive] = useState(false);
  const [pending, setPending] = useState(false);
  const [snapshot, setSnapshot] = useState<VehicleReading | null>(null);
  const [status, setStatus] = useState("Нажмите кнопку, затем заведите двигатель вручную.");
  const [error, setError] = useState("");
  const cancelled = useRef(false);
  const latest = useRef(reading);
  latest.current = reading;
  useEffect(() => {
    if (!active) return;
    cancelled.current = false;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    let consecutive = 0;
    const started = Date.now();
    const source = latest.current;
    const poll = async () => {
      if (disposed || cancelled.current) return;
      setPending(true);
      try {
        const next = await identifyVehicle(source.port, source.baud);
        if (disposed || cancelled.current) return;
        if (source.vin && next.vin !== source.vin) throw new Error("VIN не подтверждён или изменился. Подключитесь заново.");
        const ecu = next.ecus.find(e => e.address === address);
        if (!ecu) throw new Error("Выбранный блок перестал отвечать.");
        setSnapshot(next);
        if (ecu.rpm === null) throw new Error("ЭБУ не вернул обороты. Автоматическое определение запуска недоступно.");
        const state = engineState(ecu.rpm, consecutive);
        consecutive = state.consecutive;
        setStatus(state.label);
        if (Date.now() - started > 5 * 60_000) {
          setStatus("Проверка завершена: достигнут лимит 5 минут. Показан последний снимок.");
          setActive(false); onBusy(false); return;
        }
        timer = setTimeout(poll, 3000);
      } catch (e) {
        if (!disposed && !cancelled.current) { setError(String(e)); setActive(false); onBusy(false); }
      } finally {
        if (!disposed) {
          setPending(false);
          if (cancelled.current) { setActive(false); onBusy(false); setStatus("Проверка остановлена. Показан последний снимок."); }
        }
      }
    };
    void poll();
    return () => { disposed = true; clearTimeout(timer); };
  }, [active, address, onBusy]);
  const ecu = snapshot?.ecus.find(e => e.address === address);
  const metrics = [
    ["Обороты", ecu?.rpm, "об/мин"], ["Температура ОЖ", ecu?.coolant, "°C"],
    ["Нагрузка двигателя", ecu?.load, "%"], ["Температура впуска", ecu?.intake, "°C"],
    ["Положение дросселя", ecu?.throttle, "%"], ["Расход воздуха", ecu?.airflow, "г/с"],
    ["Напряжение ЭБУ", ecu?.voltage, "В"],
    ["Питание · ELM327", snapshot?.adapter_voltage, "В"],
  ] as const;
  return <Card>
    <CardHeader>
      <CardTitle>Проверка работающего двигателя</CardTitle>
      <CardDescription>ECU {address} · запуск вручную, приложение только читает параметры.</CardDescription>
    </CardHeader>
    <CardContent className="space-y-5">
      <p className="text-sm text-muted-foreground">Зажигания ON недостаточно для проверки работы двигателя. Заведите автомобиль на открытом воздухе, оставьте его неподвижным со стояночным тормозом.</p>
      <div className="flex flex-wrap gap-3">
        <Button disabled={disabled || active || pending} onClick={() => {
          setSnapshot(null); setError(""); setStatus("Ожидаем ответ ЭБУ и ручной запуск…"); onBusy(true); setActive(true);
        }}>
          {active ? <LoaderCircle className="animate-spin" /> : <Play />}
          {active ? "Проверяем двигатель…" : "Начать проверку запуска"}
        </Button>
        {active && <Button variant="outline" onClick={() => {
          cancelled.current = true;
          if (!pending) { setActive(false); onBusy(false); setStatus("Проверка остановлена. Показан последний снимок."); }
          else setStatus("Останавливаем после завершения текущего чтения…");
        }}><Square />Остановить</Button>}
      </div>
      <p role="status" className="text-sm">{status}</p>
      {error && <p role="alert" className="text-sm text-destructive">{error} Автообновление остановлено; прежние значения не являются текущими.</p>}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map(([label, value, unit]) => <div key={label} className="rounded-xl border bg-muted/30 p-4">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-3 text-2xl tabular-nums">{value == null ? "—" : value.toLocaleString("ru-RU", { maximumFractionDigits: 1 })} <span className="text-sm text-muted-foreground">{unit}</span></p>
          {value == null && <p className="mt-2 text-xs text-muted-foreground">{snapshot ? "Данные не получены" : "Ожидаем чтение"}</p>}
        </div>)}
      </div>
      <p className="text-xs text-muted-foreground">{snapshot ? `Последний снимок: ${new Date(snapshot.capturedAt).toLocaleTimeString("ru-RU")}. ` : ""}Последовательное чтение с паузой 3 секунды между проверками. Само чтение может занять до трёх минут; это не непрерывный поток. Остановка дождётся текущего запроса.</p>
    </CardContent>
  </Card>;
}
