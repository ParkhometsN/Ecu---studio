# Архитектура ECU Studio

## Вход и состояния

`src/main.tsx` подключает единственный файл темы `src/shadcn.css`, включает dark и TooltipProvider. Шрифты загружаются из npm-пакета Inter локально, без запроса к Google Fonts.

`src/App.tsx` управляет тремя состояниями:

- `gate`: карточка подключения, проверка зажигания, выбор порта/скорости, вход в демо.
- `demo`: навигация по разделам и синтетический ScanData. Новый скан сохраняется локально.
- `vehicle`: отдельный VehicleWorkspace с реальными ответами. Данные демо сюда не подмешиваются.

Режим не сохраняется между запусками. Завершение сеанса возвращает к подключению. Ошибка сохранения демо показывается пользователю.

## Интерфейс dashboard-01

Блок установлен командой `npx shadcn@latest add dashboard-01` в проект с `style: base-rhea`. Компоненты блока адаптированы для Vite и реальной навигации, примерные бизнес-данные удалены.

| Файл                                        | Ответственность                                                    |
| ------------------------------------------- | ------------------------------------------------------------------ |
| `src/components/app-sidebar.tsx`            | Общий Sidebar для демо и автомобиля; быстрый скан, профиль, выход  |
| `src/components/nav-main.tsx`               | Группы пунктов, активный раздел, счётчик кодов, мобильное закрытие |
| `src/components/site-header.tsx`            | SidebarTrigger, название раздела, режим, действия                  |
| `src/components/section-cards.tsx`          | Демо-показатели, источник и красный статус активных DTC            |
| `src/components/chart-area-interactive.tsx` | Демо-график RPM, переключение 15/30 секунд, tooltip                |
| `src/components/ui/*`                       | Готовые примитивы shadcn/ui, включая SidebarInset, Chart и Card    |
| `src/shadcn.css`                            | Токены Neutral/Blue, Rhea, Inter; единственный источник темы       |
| `components.json`                           | Настройки генератора и алиасы `@/* → src/*`                        |

Для новых элементов используйте `npx shadcn@latest add <component>`. Изменение пресета может перезаписать тему: проверяйте diff. Не возвращайте старые ручные глобальные стили или другой импорт CSS.

## Диагностические модули

| Файл                                                       | Что делает                                                                             |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `components/connection-screen.tsx`                         | Подключение, VehicleWorkspace, повторное чтение, VIN-профиль, экспорт реального снимка |
| `components/ecu-readout.tsx`                               | Параметры и DTC выбранного реального CAN-адреса                                        |
| `components/engine-guidance.tsx`, `lib/engine-guidance.ts` | Подсказка запуска по последнему RPM; null не считается остановленным двигателем        |
| `components/diagnostic-workflows.tsx`                      | Демо-ЭБУ, разбор DTC, документы пробега, обучение, журнал                              |
| `lib/vehicle.ts`                                           | Типы ответа, Tauri invoke, сохранение профиля по VIN                                   |
| `lib/demo.ts`, `lib/types.ts`                              | Синтетический сеанс и типы демо                                                        |
| `lib/diagnostics.ts`                                       | Неизменяемое преобразование демо-сброса, валидация документа пробега                   |
| `lib/storage.ts`                                           | localStorage, лимиты истории, JSON/CSV                                                 |
| `src-tauri/src/lib.rs`                                     | Регистрация native-команд                                                              |
| `src-tauri/src/obd.rs`                                     | Serial ELM327, CAN/ISO-TP, VIN, PID/DTC и тесты                                        |

## Путь реальных данных

`ConnectionScreen → identifyVehicle(port, baud) → invoke('identify_vehicle') → Rust serial → ELM327 → ответ CAN → проверка и декодирование → VehicleReading → VehicleWorkspace → EcuReadout`.

Rust возвращает adapter, protocol, VIN, список адресов, параметры и предупреждения. Frontend добавляет port, baud и capturedAt после завершения чтения. Это время получения снимка приложением, не timestamp каждого отдельного датчика. Повторное чтение заменяет снимок целиком; при ошибке предыдущий остаётся с явным сообщением о его давности.

## Хранилище и экспорт

- `ecu-studio.scans.v1`: до 100 демо-сеансов.
- `ecu-studio.events.v1`: до 250 локальных событий.
- `ecu-studio.mileage-documents.v1`: документы-основания, не запись в автомобиль.
- `ecu-studio.profile.<VIN>`: подтверждённые name/year/engine.
- Sidebar сохраняет только cookie открытости; состояние приложения не восстанавливает сеанс автоматически.

Демо JSON содержит scans/events/mileageDocuments; CSV содержит строки DTC. Реальный JSON содержит текущий снимок, подтверждённый профиль и `source: vehicle-read-only`. Автоматического сохранения реальных снимков в историю пока нет. SQLite и сервер отсутствуют.
