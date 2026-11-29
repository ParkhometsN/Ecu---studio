export type Section =
  | "Обзор"
  | "Подключение"
  | "Обнаруженные ЭБУ"
  | "Ошибки DTC"
  | "Поток данных"
  | "Конфигурация"
  | "Сервисные операции"
  | "Пробег"
  | "История диагностики"
  | "AI ассистент"
  | "Отчёты"
  | "Настройки"
  | "Обучение";
export type EventRecord = {
  id: string;
  title: string;
  detail: string;
  date: string;
  source: "demo" | "local";
  kind: "scan" | "info" | "warning";
};
export type ScanData = {
  id: string;
  createdAt: string;
  dtcs: { code: string; description: string; status: "active" | "stored" }[];
  ecus: { name: string; address: string; status: string; dtcs: number }[];
  voltage: number;
  rpm: number;
  coolant: number;
  demo: true;
};
