# FlipTap — 3D-сайт продукта

Next.js 16 (App Router) · React Three Fiber · Drei · GSAP ScrollTrigger · Lenis · Tailwind CSS v4

```bash
npm install
npm run dev          # http://localhost:3000
npm run build && npm start
```

## Страницы
| Маршрут | Что там |
|---|---|
| `/` | Закреплённый Canvas, модель вращается по Y/X от скролла, карточки слева/справа |
| `/about` | Взрыв-схема: 13 узлов разъезжаются по скроллу, детали модулей расслаиваются, 3D-выноски |
| `/buy` | Конфигуратор (цвет корпуса/кнопок вживую на модели), количество, форма заказа |
| `/play` | Игра: START на модели → переворот → 30-секундный раунд. Люки открываются случайно, кнопка светится зелёным (жми, +10, серия даёт ×2/×3) или красным (не жми, −15). Рекорд — в localStorage. Логика — `hooks/useFlipTapGame.ts` |
| `/opensource` | GitHub, скачивание STEP/GLB, документация, распиновка, спецификации |

## Структура
```
app/                 маршруты, layout, template.tsx (переход страниц)
components/canvas/   3D-слой: Scene, Loader, AdaptiveCamera, *Product
components/ui/       DOM-слой: Header, SmoothScroll, *Experience, Configurator
hooks/               useProductModel, useScrollProgress, useMediaQuery
lib/content.ts       MODEL_PATH, тексты, этапы взрыв-схемы
scripts/             step-to-glb.mjs — конвертер CAD → GLB
```

## Замена модели
- Глобально: `MODEL_PATH` в `lib/content.ts`.
- Точечно: проп `modelPath` у `<HomeExperience/>`, `<AboutExperience/>`, `<ProductModel/>`, или `useProductModel(path)`.
- Новая CAD-сборка: `npm run convert:model -- path/to/model.step public/models/fliptap.glb`.
  Конвертер группирует детали по именам (правила `GROUPS` в скрипте); имена групп
  используются в `EXPLODE_STAGES` (`lib/content.ts`).

## Что заменить перед релизом
- Цены, характеристики, распиновка и лицензии — проверить тексты.

## Заказы
Форма на `/buy` отправляет заказ в `/api/orders`; цену сервер считает сам (`lib/order.ts`).

- **Локально:** заказы лежат в `.data/orders.json`.
- **Vercel:** Storage → подключить Upstash Redis (`KV_REST_API_URL` и `KV_REST_API_TOKEN` добавятся сами), затем redeploy.
  Заказы — в хеше `fliptap:orders`. Без Redis форма вернёт ошибку.

## Тесты
| Команда | Что проверяет |
|---|---|
| `npm test` | `tests/unit` (чистые функции, модель, CSP) и `tests/whitebox` (ветки кода: API, хранилище, игра, компоненты) |
| `npm run test:coverage` | то же с покрытием и порогами |
| `npm run test:e2e` | `tests/blackbox`: собранный сайт в Chromium и мобильном Safari |
| `npm run test:all` | типы, покрытие и e2e |

Перед первым e2e: `npx playwright install chromium webkit`. Заказы из тестов в `.data` не попадают.
После замены модели обновите `?v=` в `MODEL_PATH`: тест покажет нужное значение.
На macOS длинный прогон запускайте как `caffeinate -i npm run test:all`, чтобы компьютер не уснул.

## Деплой на Vercel

Проект готов к деплою без настроек: `vercel.json` (Next.js, `npm ci`), `.vercelignore`
(исходный STEP в корне не загружается), `engines.node >= 20.9`, `metadataBase`
берётся из системной переменной `VERCEL_PROJECT_PRODUCTION_URL`. Для приёма заказов нужен Redis — см. «Заказы».

**Через GitHub (рекомендуется):**
```bash
git init && git add . && git commit -m "FlipTap site"
git remote add origin git@github.com:<you>/fliptap.git && git push -u origin main
```
Затем на vercel.com → Add New → Project → Import репозитория → Deploy.
Каждый push в `main` будет выкатываться автоматически, PR получают preview-ссылки.

**Через CLI:**
```bash
npm i -g vercel
vercel        # preview
vercel --prod # production
```
