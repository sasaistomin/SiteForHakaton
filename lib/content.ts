/**
 * Единая точка правды для модели и текстов продукта.
 * Чтобы заменить 3D-модель — поменяйте MODEL_PATH (или передайте проп
 * `modelPath` в <ProductModel/> / хук useProductModel).
 * `?v=` — начало SHA-256 файла: модель кэшируется на год, новая версия должна менять адрес
 * (тест tests/unit/content.test.ts подскажет нужное значение).
 */
export const MODEL_PATH = '/models/fliptap.glb?v=451188c0';

export const PRODUCT = {
  name: 'FlipTap',
  version: 'v3',
  tagline: 'Шесть люков. Одна секунда на решение.',
  description:
    'Открытая игровая платформа на Arduino: сервоприводы распахивают люки, RGB-подсветка задаёт правила, а ты успеваешь или нет.',
  price: 12900,
  dimensions: '303 × 148 × 265 мм',
};

export type Feature = { id: string; kicker: string; title: string; text: string; stat: string; statLabel: string };

/** Карточки на главной — появляются слева/справа поочерёдно при скролле. */
export const FEATURES: Feature[] = [
  {
    id: 'hatches',
    kicker: '01 / Механика',
    title: 'Шесть люков на сервоприводах',
    text: 'Каждый люк открывает свой SG90 через рычаг и тягу. Ход створки 90°, время открытия около 120 мс.',
    stat: '6×',
    statLabel: 'SG90 servo',
  },
  {
    id: 'light',
    kicker: '02 / Свет',
    title: 'RGB в световом колодце',
    text: 'Под каждой створкой стоят адресуемый RGB-светодиод и оранжевый световод. Цвет задаёт правило раунда.',
    stat: '16M',
    statLabel: 'цветов',
  },
  {
    id: 'input',
    kicker: '03 / Ввод',
    title: 'Тактильные янтарные кнопки',
    text: 'Шесть кнопок с крупными колпачками и отдельная кнопка «Старт». Входы опрашиваются каждые 2 мс.',
    stat: '2 мс',
    statLabel: 'опрос кнопок',
  },
  {
    id: 'display',
    kicker: '04 / Экран',
    title: 'LCD 1602 по I²C',
    text: 'Счёт, таймер и подсказки на синем дисплее. Всего четыре провода до платы.',
    stat: '16×2',
    statLabel: 'символов',
  },
  {
    id: 'power',
    kicker: '05 / Автономность',
    title: '2 × 18650 и USB-C',
    text: 'Контроллер IP5306 заряжает аккумуляторы от USB-C и показывает уровень четырьмя светодиодами.',
    stat: '≈8 ч',
    statLabel: 'игры без провода',
  },
  {
    id: 'open',
    kicker: '06 / Open Source',
    title: 'Открыто до последнего винта',
    text: 'STEP-сборка, прошивка и схема шилда лежат в открытом доступе. Печатается на любом FDM-принтере.',
    stat: '157',
    statLabel: 'деталей в CAD',
  },
];

/**
 * Этапы взрыв-схемы на /about. `groups` — имена узлов в GLB (см. scripts/step-to-glb.mjs),
 * `offset` — вектор смещения узла (в единицах сцены) при полном разлёте.
 */
export type ExplodeStage = {
  id: string;
  title: string;
  subtitle: string;
  text: string;
  specs: string[];
  groups: Record<string, [number, number, number]>;
};

const hatchOffset = (i: number): [number, number, number] => {
  const side = i % 2 === 1 ? -1 : 1; // нечётные — левый ряд
  const row = Math.floor((i - 1) / 2); // 0 — задний ряд
  return [side * 0.42, 0.62 + row * 0.06, (row - 1) * 0.22];
};

export const EXPLODE_STAGES: ExplodeStage[] = [
  {
    id: 'top',
    title: 'Верхняя панель',
    subtitle: 'PETG, 3 мм · 13 винтов M3',
    text: 'Наклонная крышка держит все шесть модулей и снимается целиком, без отключения проводов.',
    specs: ['Наклон 12°', 'Вставки M3 под пайку'],
    groups: { top: [0, 1.3, -0.15] },
  },
  {
    id: 'hatches',
    title: 'Модули люков',
    subtitle: '6 × одинаковый узел',
    text: 'Створка, рамка, ось с кронштейнами, рычаг, тяга и сервопривод SG90. Под створкой кнопка и RGB-светодиод в световом колодце.',
    specs: ['16 деталей в узле', 'Взаимозаменяемы'],
    groups: Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => [`hatch_${i}`, hatchOffset(i)])),
  },
  {
    id: 'display',
    title: 'Дисплей и управление',
    subtitle: 'LCD1602 I²C · Start · Buzzer',
    text: 'Синий символьный экран, кнопка старта и пьезо-пищалка вынесены на фронтальную грань, куда и смотрит игрок.',
    specs: ['Адрес I²C 0x27', 'Пьезо 85 дБ'],
    groups: { display: [-0.15, 0.1, 0.85], control: [0.35, 0.05, 0.75] },
  },
  {
    id: 'brain',
    title: 'Мозг',
    subtitle: 'Arduino Uno + шилд FlipTap',
    text: 'Шилд разводит 6 серво, 6 кнопок, 6 RGB и I²C на JST-разъёмы. Никакой макетки и «паутины» Dupont.',
    specs: ['ATmega328P · 16 МГц', '14 JST-разъёмов'],
    groups: { brain: [0, -0.35, -0.9] },
  },
  {
    id: 'power',
    title: 'Питание',
    subtitle: '2 × 18650 · IP5306 · USB-C',
    text: 'Два аккумулятора в держателе, контроллер заряда и клавишный выключатель. Заряд от любого USB-C адаптера.',
    specs: ['5 В / 2.1 А', 'Индикация 4 LED'],
    groups: { power: [0.95, -0.35, 0.15] },
  },
  {
    id: 'shell',
    title: 'Корпус и проводка',
    subtitle: 'Body · 26 кабелей',
    text: 'Жёсткий короб с рёбрами и ножками. Каждый кабель промаркирован и идёт по своему каналу.',
    specs: ['303 × 148 × 265 мм', 'Печать без поддержек'],
    groups: { wiring: [-0.1, -0.55, 0.05], shell: [0, -0.95, 0] },
  },
];

export const SPECS: [string, string][] = [
  ['Габариты', '303 × 148 × 265 мм'],
  ['Контроллер', 'Arduino Uno (ATmega328P)'],
  ['Приводы', '6 × SG90, 180°'],
  ['Подсветка', '6 × RGB LED'],
  ['Дисплей', 'LCD1602, I²C'],
  ['Питание', '2 × 18650, IP5306, USB-C'],
  ['Автономность', '≈ 8 часов'],
  ['Деталей в сборке', '157'],
];

export const LINKS = {
  github: 'https://github.com/sasaistomin/SiteForHakaton',
  docs: '#docs',
};
