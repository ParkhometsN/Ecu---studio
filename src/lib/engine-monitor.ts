export function engineState(rpm: number | null, previous: number) {
  if (rpm === null || !Number.isFinite(rpm) || rpm < 0)
    return { consecutive: 0, label: "Обороты не получены — запуск не подтверждён" };
  if (rpm === 0) return { consecutive: 0, label: "Ожидаем ручной запуск двигателя" };
  if (rpm < 400) return { consecutive: 0, label: "Есть вращение — ожидаем устойчивые обороты" };
  const consecutive = previous + 1;
  return { consecutive, label: consecutive >= 2 ? "Работа двигателя подтверждена двумя чтениями" : "Обороты получены — проверяем повторно" };
}
