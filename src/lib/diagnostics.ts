import type { ScanData } from "./types";
export function clearStoredDemo(scan: ScanData): ScanData {
  if (scan.demo !== true)
    throw new Error("Эта операция доступна только для демо-данных.");
  const dtcs = scan.dtcs.filter((d) => d.status !== "stored");
  return {
    ...scan,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    dtcs,
    ecus: scan.ecus.map((e) =>
      e.address === "7E8" ? { ...e, dtcs: dtcs.length } : { ...e },
    ),
  };
}
export type MileageRecord = {
  id: string;
  date: string;
  observed: number;
  confirmed: number;
  evidence: string;
  reason: string;
  scope: "demo-document";
  status: "documented-not-written";
};
export function mileageRecord(
  observed: string,
  confirmed: string,
  evidence: string,
  reason: string,
): MileageRecord {
  const values = [observed, confirmed];
  if (values.some((v) => !/^\d{1,7}$/.test(v.trim())))
    throw new Error(
      "Укажите целое значение от 0 до 9 999 999 км в обоих полях.",
    );
  if (evidence.trim().length < 8 || reason.trim().length < 8)
    throw new Error(
      "Укажите документ-основание и причину — не менее 8 символов в каждом поле.",
    );
  return {
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
    observed: Number(observed),
    confirmed: Number(confirmed),
    evidence: evidence.trim(),
    reason: reason.trim(),
    scope: "demo-document",
    status: "documented-not-written",
  };
}
