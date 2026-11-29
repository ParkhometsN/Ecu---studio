import type { ScanData } from "./types";
export function makeDemoScan(): ScanData {
  const createdAt = new Date().toISOString();
  return {
    id: crypto.randomUUID(),
    createdAt,
    demo: true,
    voltage: 14.2,
    rpm: 812,
    coolant: 87,
    dtcs: [
      {
        code: "P0301",
        description: "Обнаружены пропуски воспламенения в цилиндре 1",
        status: "active",
      },
      {
        code: "P0420",
        description: "Эффективность каталитической системы ниже порога",
        status: "stored",
      },
    ],
    ecus: [
      {
        name: "Двигатель · ECM",
        address: "7E8",
        status: "Связь установлена",
        dtcs: 2,
      },
      { name: "ABS", address: "—", status: "Не проверено", dtcs: 0 },
      { name: "SRS / Airbag", address: "—", status: "Не проверено", dtcs: 0 },
      { name: "BCM / UCH", address: "—", status: "Не проверено", dtcs: 0 },
    ],
  };
}
