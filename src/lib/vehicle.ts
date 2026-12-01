import { invoke, isTauri } from "@tauri-apps/api/core";
export type PortInfo = { path: string; label: string };
export type EcuReading = {
  address: string;
  rpm: number | null;
  coolant: number | null;
  voltage: number | null;
  odometer: number | null;
  load: number | null;
  intake: number | null;
  throttle: number | null;
  airflow: number | null;
  mil: boolean | null;
  stored: string[] | null;
  pending: string[] | null;
  permanent: string[] | null;
  warnings: string[];
};
export type VehicleReading = {
  ecus: EcuReading[];
  port: string;
  baud: number;
  adapter: string;
  adapter_voltage: number | null;
  protocol: string;
  vin: string | null;
  responders: string[];
  warnings: string[];
  capturedAt: string;
};
export type VehicleProfile = { name: string; year: string; engine: string };
export const listPorts = () =>
  isTauri() ? invoke<PortInfo[]>("list_obd_ports") : Promise.resolve([]);
export const identifyVehicle = async (
  port: string,
  baud: number,
): Promise<VehicleReading> => {
  if (!isTauri())
    throw new Error("USB-подключение доступно в установленном приложении.");
  const data = await invoke<
    Omit<VehicleReading, "capturedAt" | "port" | "baud">
  >("identify_vehicle", { port, baud });
  return { ...data, port, baud, capturedAt: new Date().toISOString() };
};
export function savedProfile(vin: string | null): VehicleProfile | null {
  if (!vin) return null;
  try {
    return JSON.parse(
      localStorage.getItem(`ecu-studio.profile.${vin}`) ?? "null",
    );
  } catch {
    return null;
  }
}
export function rememberProfile(vin: string, profile: VehicleProfile) {
  localStorage.setItem(`ecu-studio.profile.${vin}`, JSON.stringify(profile));
}
