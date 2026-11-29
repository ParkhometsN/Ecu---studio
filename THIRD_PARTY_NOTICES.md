# Сторонние компоненты

- UI-примитивы и адаптированные файлы dashboard-01 получены из [shadcn/ui](https://github.com/shadcn-ui/ui), MIT. Источник блока: https://ui.shadcn.com/blocks/dashboard . Изменения ECU Studio подключают навигацию и диагностические данные, сохраняя компоненты Sidebar/Card/Chart.
- Базовые интерактивные элементы: [Base UI](https://github.com/mui/base-ui), MIT.
- Иконки: [Lucide](https://github.com/lucide-icons/lucide), ISC.
- Шрифт: [Inter](https://github.com/rsms/inter), SIL Open Font License 1.1, локальная поставка через fontsource.
- React, Recharts, Vite, Tauri и serialport используются как зависимости. Полные лицензии поставляются соответствующими пакетами/crates; точные версии закреплены в lock-файлах.

Код DDT4All и сторонние базы ЭБУ в репозиторий не включены. Лицензия DDT4All не назначается автоматически этому проекту. Выбор лицензии собственного кода ECU Studio остаётся за владельцем; публичный репозиторий сам по себе не означает разрешение на любое использование.

## shadcn/ui — MIT

Copyright (c) 2023 shadcn

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Логотип Nissan

`src/assets/brands/nissan.svg` — логотип с [официального сайта Nissan USA](https://www.nissanusa.com/content/dam/Nissan/us/Navigation/sitesimp/nissan-logo-white.svg), используется для обозначения марки в профиле автомобиля. Права на товарный знак принадлежат Nissan. Он не распространяется под MIT-лицензией UI и не означает связи проекта с производителем.
