import type { MileageRecord } from "./diagnostics";
import type { EventRecord, ScanData } from "./types";
const EVENTS = "ecu-studio.events.v1";
const SCANS = "ecu-studio.scans.v1";
function read<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}
export const getEvents = () => read<EventRecord[]>(EVENTS, []);
export const getScans = () => read<ScanData[]>(SCANS, []);
export function saveScan(scan: ScanData) {
  const scans = [scan, ...getScans()].slice(0, 100);
  localStorage.setItem(SCANS, JSON.stringify(scans));
  const event: EventRecord = {
    id: crypto.randomUUID(),
    title: "Диагностический скан завершён",
    detail: `Demo Mode · ${scan.dtcs.length} кода · ${scan.ecus.length} блока`,
    date: scan.createdAt,
    source: "demo",
    kind: scan.dtcs.length ? "warning" : "scan",
  };
  localStorage.setItem(
    EVENTS,
    JSON.stringify([event, ...getEvents()].slice(0, 250)),
  );
}
export function exportJson() {
  const data = {
    exportedAt: new Date().toISOString(),
    scans: getScans(),
    events: getEvents(),
    mileageDocuments: getMileageRecords(),
  };
  download(
    JSON.stringify(data, null, 2),
    "ecu-studio-export.json",
    "application/json",
  );
}
export function exportCsv() {
  const rows = [
    ["Дата", "Режим", "ЭБУ", "Код", "Описание"],
    ...getScans().flatMap((s) =>
      s.dtcs.length
        ? s.dtcs.map((d) => [
            s.createdAt,
            "DEMO",
            s.ecus.map((e) => e.name).join("; "),
            d.code,
            d.description,
          ])
        : [
            [
              s.createdAt,
              "DEMO",
              s.ecus.map((e) => e.name).join("; "),
              "",
              "Ошибок не найдено",
            ],
          ],
    ),
  ];
  download(
    "\ufeff" +
      rows
        .map((row) =>
          row.map((v) => '"' + String(v).replace(/"/g, '""') + '"').join(","),
        )
        .join("\n"),
    "ecu-studio-diagnostics.csv",
    "text/csv;charset=utf-8",
  );
}
function download(content: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const MILEAGE = "ecu-studio.mileage-documents.v1";
export const getMileageRecords = () => read<MileageRecord[]>(MILEAGE, []);
export function saveMileageRecord(record: MileageRecord) {
  localStorage.setItem(
    MILEAGE,
    JSON.stringify([record, ...getMileageRecords()]),
  );
}
export function logAction(title: string, detail: string) {
  const event: EventRecord = {
    id: crypto.randomUUID(),
    title,
    detail,
    date: new Date().toISOString(),
    source: "local",
    kind: "info",
  };
  localStorage.setItem(
    EVENTS,
    JSON.stringify([event, ...getEvents()].slice(0, 250)),
  );
}

/** Removes only explicitly synthetic scans/events. Other records and profiles are untouched. */
export function clearDemoHistory() {
  const previousScans = localStorage.getItem(SCANS);
  const previousEvents = localStorage.getItem(EVENTS);
  const scans = getScans().filter((scan) => scan.demo !== true);
  const events = getEvents().filter((event) => event.source !== "demo");
  try {
    localStorage.setItem(SCANS, JSON.stringify(scans));
    localStorage.setItem(EVENTS, JSON.stringify(events));
  } catch (error) {
    // Restore the first key if the second write failed (for example, quota errors).
    if (previousScans === null) localStorage.removeItem(SCANS);
    else localStorage.setItem(SCANS, previousScans);
    if (previousEvents === null) localStorage.removeItem(EVENTS);
    else localStorage.setItem(EVENTS, previousEvents);
    throw error;
  }
}
