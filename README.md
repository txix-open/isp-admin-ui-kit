# isp-admin-ui-kit

[![npm version](https://img.shields.io/npm/v/isp-admin-ui-kit.svg)](https://www.npmjs.com/package/isp-admin-ui-kit)

React-библиотека для проектов, которым нужна готовая админ-панель ISP. Подключите `AdminBase` и Redux-хранилище, чтобы получить общий лейаут, маршрутизацию, меню с учётом прав и встроенные страницы. Разделы приложения можно добавить через `customRouters`.

## 📑 Содержание

- [Возможности](#-возможности)
- [Установка и зависимости](#-установка-и-зависимости)
- [Настройка Monaco Editor](#-настройка-monaco-editor)
  - [Monaco Workers в Vite](#monaco-workers-в-vite)
- [Быстрый старт](#-быстрый-старт)
- [Настройка компонента AdminBase](#-настройка-компонента-adminbase)
- [Работа с данными и Store](#-работа-с-данными-и-store)
- [Встроенные страницы](#-встроенные-страницы)
- [Разработка и обновление версии](#-разработка-и-обновление-версии)
  - [Тестирование](#тестирование)

---

## 🚀 Возможности

- **Общий интерфейс.** `PageLayout` и `PageHeader` для встроенных и пользовательских разделов, светлая и тёмная темы Ant Design.
- **Маршрутизация и права.** Встроенный роутер, меню с учётом разрешений и подключение маршрутов приложения.
- **Данные.** Redux Toolkit, RTK Query и готовые API-сервисы для встроенных разделов.
- **Конфигурации модулей.** Форма по JSON Schema, JSON и редактор Monaco, история и сравнение версий, предупреждение при уходе с несохранёнными изменениями.
- **Авторизация.** Вход и выход администратора, включая OAuth через СУДИР.

### OAuth / СУДИР

При включённом `ENABLE_OAUTH_LOGIN` кнопка входа получает `loginUrl` через
`/api/admin/ui_settings/oauth`. Возврат от провайдера обрабатывается на публичном
маршруте `/sudir?code=...`. В настройках провайдера укажите redirect URL этой
страницы с учётом домена и базового пути приложения (например,
`https://example.com/admin/sudir` для `BASE_URL=/admin/`).

Страница отправляет `POST /api/admin/auth/login_with_oauth` с
`{ "authCode": "<code>", "clientName": "<CLIENT_NAME>" }` и заголовком
`X-APPLICATION-TOKEN`. API-пути также учитывают `BASE_URL`. Значения `CLIENT_NAME`
и `APP_TOKEN` берутся из runtime-конфига, с fallback на `VITE_CLIENT_NAME` и
`VITE_APP_TOKEN`. После получения `headerName` и `token` сессия сохраняется,
а пользователь возвращается на исходную страницу. При ошибке можно вернуться
на страницу входа и начать авторизацию заново.

При выходе настройки OAuth запрашиваются для того же `CLIENT_NAME`, затем
`POST /api/admin/auth/logout` завершает сессию администратора. После этого
локальная сессия очищается и браузер переходит на полученный `logoutUrl`.

---

## 📦 Установка и зависимости

### 1. Установка пакета

```bash
npm install isp-admin-ui-kit
```

### 2. Совместимые зависимости

Приложение и кит используют общие экземпляры React и React DOM. При интеграции сверяйте версии с `peerDependencies` установленной версии пакета. Ниже указаны диапазоны из текущего `package.json`.

При переходе на `isp-admin-ui-kit` 3.0.0 обновите в приложении `isp-ui-kit`
до `^3.0.0`, `react-router-dom` до `^7.18.6` и `axios` до `^1.20.0`, если
соответствующие зависимости ещё на более ранних версиях. Обновляйте оба кита
вместе в `dependencies` приложения и пересоберите его lock-файл.

Разработка и проверки кита выполняются на React и React DOM 19.3.1 с типами
React 19. Для приложения на React 19 устанавливайте `react` и `react-dom`
одной версии; в TypeScript-проекте также обновите `@types/react` и
`@types/react-dom` до ветки 19. React остаётся peer-зависимостью и не
включается в сборку кита.

```json
{
  "@ant-design/icons": "^6.2.5",
  "@dagrejs/dagre": "^3.0.0",
  "@monaco-editor/react": "^4.7.0",
  "@reduxjs/toolkit": "^2.12.0",
  "antd": ">=6.0.0",
  "axios": "^1.20.0",
  "dayjs": "^1.11.21",
  "isp-ui-kit": "^3.0.1",
  "monaco-editor": "^0.58.0",
  "react": ">=18",
  "react-dom": ">=18",
  "react-hook-form": "^7.78.0",
  "react-redux": "^9.3.0",
  "react-router-dom": "^7.18.6",
  "reactflow": "^11.11.4",
  "redoc": "^2.5.3",
  "yaml": "^2.9.0"
}
```

---

## ⚙️ Настройка Monaco Editor

> ⚠️ **Критически важно:** Компоненты библиотеки, использующие редактор кода, **не будут работать** без предварительной инициализации loader.

Необходимо выполнить конфигурацию и инициализацию монико-редактора в точке входа вашего приложения (например, `main.tsx` или `index.tsx`) **до** рендеринга компонента `AdminBase`.

```tsx
import { loader } from '@monaco-editor/react'
import * as monaco from 'monaco-editor'

// Конфигурация loader
loader.config({ monaco })

// Инициализация
loader.init().then(() => {
  console.log('Monaco Editor initialized')
  // Здесь можно запустить рендер приложения, если требуется гарантия загрузки
})
```

**Пример полной точки входа (`main.tsx`):**

```tsx
import { loader } from '@monaco-editor/react'
import { baseSetupStore, AdminBase } from 'isp-admin-ui-kit'
import * as monaco from 'monaco-editor'
import React from 'react'
import ReactDOM from 'react-dom/client'
import { Provider } from 'react-redux'

// 1. Настройка Monaco
loader.config({ monaco })
loader.init().then(() => {
  // 2. Инициализация Store
  const store = baseSetupStore()

  // 3. Рендер приложения
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <Provider store={store}>
        <AdminBase />
      </Provider>
    </React.StrictMode>
  )
})
```

### Monaco Workers в Vite

Подключите workers в точке входа Vite до вызова `loader.init()`. Для другого сборщика настройте загрузку workers по его правилам.

```tsx
import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';

// импорт worker-файлов
import editorWorker from 'monaco-editor/editor/editor.worker?worker';
import cssWorker from 'monaco-editor/languages/features/css/css.worker?worker';
import htmlWorker from 'monaco-editor/languages/features/html/html.worker?worker';
import jsonWorker from 'monaco-editor/languages/features/json/json.worker?worker';
import tsWorker from 'monaco-editor/languages/features/typescript/ts.worker?worker';

// настройка окружения Monaco
self.MonacoEnvironment = {
    getWorker(_: unknown, label: string) {
        if (label === 'json') return new jsonWorker();
        if (label === 'css' || label === 'scss' || label === 'less') return new cssWorker();
        if (label === 'html' || label === 'handlebars' || label === 'razor') return new htmlWorker();
        if (label === 'typescript' || label === 'javascript') return new tsWorker();
        return new editorWorker();
    },
};

// конфигурация loader
loader.config({ monaco });

// инициализация
loader.init();
```

---

## ⚡ Быстрый старт

После настройки Monaco оберните `AdminBase` в Redux `Provider`. `AdminBase` сам создаёт роутер и устанавливает базовый путь из `BASE_URL`. Пользовательские маршруты передавайте через `customRouters`.

```tsx
import { baseSetupStore, AdminBase } from 'isp-admin-ui-kit'
import { Provider } from 'react-redux'

const store = baseSetupStore()

const App = () => {
  return (
    <Provider store={store}>
      <AdminBase />
    </Provider>
  )
}
```

---

## ⚙️ Настройка компонента AdminBase

Компонент `AdminBase` поддерживает гибкую настройку через пропсы.

### Параметры компонента

| Название | Описание | Пример |
| --- | --- | --- |
| `customRouters` | Массив объектов маршрутов. | `[{ route, element, label, key }]` |
| `configProviderProps` | Пропсы для `ConfigProvider` (Ant Design). | `{ theme: lightTheme, locale: ru }` |
| `defaultRoutePath` | Путь для редиректа с главной страницы (`/`). | `"/modules"` |
| `excludePermissions` | Массив пермишенов для скрытия стандартных страниц. | `[PermissionKeysType.user_view]` |

### Маршрутизация (`customRouters`)

> ⚠️ **Важно:** Для корректной работы пунктов меню значения полей `route` и `key` **должны совпадать**.

| Параметр | Тип | Описание |
| --- | --- | --- |
| `route` | `string` | Путь маршрута (URL). |
| `element` | `ReactNode` | Компонент, отображаемый по маршруту. |
| `label` | `string` | Название маршрута (текст в меню). |
| `key` | `string` | Уникальный ключ маршрута (должен совпадать с `route`). |
| `permissions` | `string[]` | Список разрешений для доступа. |
| `icon` | `ReactNode` | Иконка маршрута. |
| `children` | `Array` | Вложенные маршруты. |
| `className` | `string` | Класс для оформления пункта меню. |

**Пример:**

```tsx
const customRouters = [
  {
    route: '/dashboard',
    key: '/dashboard',
    label: 'Dashboard',
    element: <Dashboard />,
    permissions: ['admin', 'user'],
    icon: <DashboardIcon />,
    className: 'red-menu'
  }
]

;<AdminBase customRouters={customRouters} />
```

### Скрытие базовых страниц (`excludePermissions`)

Для скрытия стандартных страниц используйте массив `excludePermissions`. Ключи импортируются через `PermissionKeysType`.

```tsx
import { PermissionKeysType } from 'isp-admin-ui-kit'

const excludePermissions = [
  PermissionKeysType.user_view,
  PermissionKeysType.session_view
]

;<AdminBase excludePermissions={excludePermissions} />
```

### Полный пример конфигурации

```tsx
<AdminBase
  customRouters={customRouters}
  configProviderProps={{ theme: lightTheme, locale: ru }}
  defaultRoutePath="/dashboard"
  excludePermissions={excludePermissions}
/>
```

---

## 🗄 Работа с данными и Store

### Подключение базового хранилища

```tsx
import { baseSetupStore } from 'isp-admin-ui-kit'
import { Provider } from 'react-redux'

const store = baseSetupStore()

;<Provider store={store}>
  <App />
</Provider>
```

### Интеграция с кастомным стором

`baseSetupStore` принимает параметр `apiServices` для подключения пользовательских редьюсеров и RTK Query сервисов.

```tsx
const apiServices = {
  modulesServiceApi,
  UIReducer
}

const store = baseSetupStore(apiServices)
```

### Использование базовых API

```tsx
import { baseApiServices } from 'isp-admin-ui-kit'

const { data, isLoading, isError } =
  baseApiServices.roleApi.useGetAllRolesQuery()
```

---

## 📄 Встроенные страницы

| Раздел | Что в нём есть |
| --- | --- |
| Приложения и группы | Списки групп и приложений, карточка приложения, выпуск и отзыв токенов |
| Доступы приложений | Просмотр маршрутов и настройка разрешённых методов |
| Модули | Подключения, конфигурации, история версий, OpenAPI и карта связей |
| Пользователи и роли | Учётные записи, назначение ролей и настройка прав |
| Сессии и журналы ИБ | Просмотр и завершение сессий, аудит событий |
| Переменные | Настройка общих значений и секретов для конфигураций |
| Git и профиль | Подключения Git, работа с файлами конфигурации, настройки учётной записи |

Профиль показывает все разрешения, назначенные учётной записи, без запроса
каталога `get_permissions`. Поиск и подсветка совпадений сохранены.

Просмотр ролей доступен по `role_view`, создание — по `role_add`, изменение
существующей роли — по `role_update`. При отсутствии права поля и сохранение
заблокированы; потеря права перед подтверждением сопровождается уведомлением.

---

## 🛠 Разработка и обновление версии

### Сборка и Storybook

```sh
npm ci
npm run build
npm run storybook
```

Сборка создаёт ESM, CommonJS и декларации TypeScript в `dist/`. Storybook запускается на порту `6006`.

### Тестирование

```sh
npx playwright install chromium
npm test
```

`npm test` запускает проверки логики и браузерные сценарии через Playwright. Для запуска только браузерных сценариев используйте `npm run test:e2e`. Стенд собирается из компонентов кита, использует фиктивные данные и блокирует сетевые запросы. При сбое скриншоты и трассировки сохраняются в `test-results/`.

Playwright подключён как зависимость для разработки. Конфигурация, тесты и отчёты исключены из npm-пакета. [Подробная инструкция по тестам](tests/README.md).

Для интерактивного запуска и отладки браузерных сценариев используйте `npm run test:e2e:ui`. Команда соберёт стенд и откроет интерфейс Playwright.

### Проверки перед push

Husky запускает `npm run check:push` перед отправкой в Git. Команда последовательно выполняет тесты, сборку пакета и сборку Storybook. Ошибка или превышение таймаута останавливает push.

Для ручной проверки запустите `npm run check:push`. Для разового пропуска хука используйте `HUSKY=0 git push`.

### Проверка на стенде без публикации в npm

В каталоге библиотеки выполните `npm run pack:stand`. Команда собирает
production-версию и создаёт `isp-admin-ui-kit-<version>.tgz` без публикации.

Скопируйте архив в `vendor/` проекта `isp-admin-ui`, затем в каталоге приложения
выполните (подставьте версию созданного архива):

```bash
npm install ./vendor/isp-admin-ui-kit-3.0.0.tgz
```

Закоммитьте в приложении архив, `package.json` и `package-lock.json` и запускайте
обычный деплой. Dockerfile должен копировать `vendor/` до установки зависимостей.
После каждой новой упаковки повторяйте установку архива, чтобы обновить checksum
в lock-файле. Для возврата на npm установите нужную опубликованную версию через
`npm install isp-admin-ui-kit@<version>`.

### Обновление версии пакета

Чтобы обновить версию пакета вручную:

1.  Обновите значение `version` в `package.json`.
2.  Добавьте соответствующую запись в `CHANGELOG.md`.
3.  Закоммитьте изменения:
    ```bash
    git commit -m "up version to X.Y.Z"
    git push
    ```

### Автоматическое обновление проектов

В репозитории представлен скрипт `update-isp-admin-ui-kit.sh` для автоматического обновления версии пакета во всех проектах.

#### Как работает скрипт

Скрипт:

1.  Читаёт конфигурацию из `.env` файла
2.  Находит текущую версию пакета из `package.json`
3.  Обновляет зависимость `isp-admin-ui-kit` в указанных проектах
4.  Выполняет `npm install`
5.  Добавляет запись в `CHANGELOG.md`
6.  Подготавливает изменения для коммита

#### Использование

```bash
# Обновить до текущей версии
./update-isp-admin-ui-kit.sh

# С обновлением patch версии проекта
./update-isp-admin-ui-kit.sh --project-patch

# С обновлением minor версии проекта
./update-isp-admin-ui-kit.sh --project-minor

# С обновлением major версии проекта
./update-isp-admin-ui-kit.sh --project-major
```

#### Настройка

Перед первым запуском необходимо настроить конфигурацию:

1.  Создайте файл `.env` на основе примера:

    ```bash
    cp .env.example .env
    ```

2.  Отредактируйте `.env`, указав:
    - `PROJECTS_DIR` — путь к директории с проектами
    - `PROJECTS` — список проектов через запятую

#### Пример `.env`

```bash
# Directory where projects are located
PROJECTS_DIR=/projects-path

# List of projects to update (comma-separated)
PROJECTS=project1,project2,project3
```

> **Важно:** Убедитесь, что:
>
> - Скрипт имеет права на выполнение: `chmod +x update-isp-admin-ui-kit.sh`
> - `.env` файл не попадает в git (уже добавлен в `.gitignore`)

---

## 📄 Лицензия

MIT License.


### Исправления зависимостей и совместимость

UI-kit требует `react-router-dom@^7.18.6` и `axios@^1.20.0`. Обновляйте эти peer
зависимости также в приложении-потребителе. Monaco обновлён до 0.58,
Mermaid — до 12. JSONViewer сам подключает минимальный полифил Buffer,
необходимый браузерной сборке парсера JSON Schema.

В корневом `package.json` оставлено только адресное исключение glob внутри
Storybook docgen-плагина до исправления его собственной зависимости.
Архивы обоих UI-пакетов хранятся только в приложении-потребителе.

Проверки: `node --test tests/*.test.mjs`,
`npx tsc --noEmit --emitDeclarationOnly false`, `npm run build:prod`,
`npm run build-storybook`, `npm audit`.
Для локальной проверки используйте Node.js 24 (`nvm use`) и `npm ci`.
Сборщик библиотеки — Rollup 4.69, Storybook 10.6 использует Vite 8.4.
TypeScript остаётся 6, Babel — 7, ESLint — 9 из-за совместимости плагинов.
ReDoc остаётся 2: версия 3 не предоставляет используемые AppStore/StoreBuilder/ErrorBoundary.
Для разработки isp-ui-kit подключён из Git по точному коммиту; нужен доступ к репозиторию isp/isp-ui-kit. Его prepare собирает dist при установке. Публичная зависимость остаётся peerDependency, а приложение устанавливает оба архива из своего vendor/.
