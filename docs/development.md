# Разработка, сборка и GitHub

## Установка зависимостей

Node.js 24 нужен в том числе для запуска тестов TypeScript через встроенный Node test runner. Используйте `npm ci` для воспроизводимой установки из package-lock. Для Tauri нужны Rust stable и Xcode Command Line Tools. Cargo.lock также хранится в Git.

```sh
npm ci
npm run dev                   # веб-интерфейс
npm run tauri -- dev           # macOS + USB
npm run build                 # TypeScript и production assets
npm test                      # демо-логика, документы, подсказки двигателя
cargo test --manifest-path src-tauri/Cargo.toml --lib
npm run tauri -- build --bundles app
```

Не запускайте веб dev и Tauri dev одновременно на одном порту: Tauri запускает Vite сам. Адрес задан в `vite.config.ts` и `src-tauri/tauri.conf.json`.

## Установка собранного приложения

1. Закройте ECU Studio через ⌘Q.
2. Скопируйте `src-tauri/target/release/bundle/macos/ECU Studio.app` в `/Applications` с заменой предыдущей сборки.
3. Откройте приложение из Applications. В демо-разделе «Настройки» проверьте версию.
4. Убедитесь, что сначала видна карточка подключения, затем в демо — inset-интерфейс и сворачиваемая навигация.

Сборка не подписана Developer ID и не notarized. Для распространения готового приложения потребуется отдельный процесс подписи и выпуска. Источники опубликованы независимо от установщика.

## Версия и проверки

Меняйте версию согласованно в package.json, Cargo.toml, tauri.conf.json и тексте приложения. Обновляйте lock-файлы. Перед выпуском проверьте вход, подсказку ON, демо, все разделы, сворачивание меню, график, экспорт и выход к подключению. Не используйте реальные команды автомобиля для тестирования оформления.

## GitHub

Репозиторий: https://github.com/ParkhometsN/Ecu---studio

Это обычный Git-репозиторий проекта. Корень должен быть папкой проекта, а не домашней директорией. Проверка: `git rev-parse --show-toplevel`.

После клонирования `git init` и повторный `remote add` не нужны. Для следующих изменений:

```sh
git checkout -b codex/describe-change
# внесите и проверьте изменения
git add src docs README.md package.json package-lock.json
git diff --cached
git commit -m "Describe the completed change"
git push -u origin codex/describe-change
```

При первом заполнении пустого репозитория основная ветка называется `main`, команда — `git push -u origin main`, без дефиса после main. Отправляются исходники и lock-файлы. `.gitignore` исключает зависимости, сборки, env, диагностические экспорты и локальные базы. Не добавляйте VIN, реальные логи автомобиля, токены или сторонние закрытые базы ЭБУ.

GitHub Actions проверяет frontend и Rust-тесты на macOS. Он не выполняет диагностику автомобиля, не подписывает приложение и не публикует установщик.
