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
  tagline: 'Шість люків. Одна секунда на рішення.',
  description:
    'Відкрита ігрова платформа на Arduino: сервоприводи відчиняють люки, RGB-підсвітка задає правила, а ти встигаєш або ні.',
  price: 12900,
  dimensions: '303 × 148 × 265 мм',
};

export type Feature = { id: string; kicker: string; title: string; text: string; stat: string; statLabel: string };

/** Карточки на главной — появляются слева/справа поочерёдно при скролле. */
export const FEATURES: Feature[] = [
  {
    id: 'hatches',
    kicker: '01 / Механіка',
    title: 'Шість люків на сервоприводах',
    text: 'Кожен люк відчиняє свій SG90 через важіль і тягу. Хід стулки 90°, час відкриття близько 120 мс.',
    stat: '6×',
    statLabel: 'SG90 servo',
  },
  {
    id: 'light',
    kicker: '02 / Світло',
    title: 'RGB у світловому колодязі',
    text: 'Під кожною стулкою стоять адресний RGB-світлодіод і помаранчевий світловод. Колір задає правило раунду.',
    stat: '16M',
    statLabel: 'кольорів',
  },
  {
    id: 'input',
    kicker: '03 / Введення',
    title: 'Тактильні бурштинові кнопки',
    text: 'Шість кнопок із великими ковпачками та окрема кнопка «Старт». Входи опитуються кожні 2 мс.',
    stat: '2 мс',
    statLabel: 'опитування кнопок',
  },
  {
    id: 'display',
    kicker: '04 / Екран',
    title: 'LCD 1602 по I²C',
    text: 'Рахунок, таймер і підказки на синьому дисплеї. Лише чотири дроти до плати.',
    stat: '16×2',
    statLabel: 'символів',
  },
  {
    id: 'power',
    kicker: '05 / Автономність',
    title: '2 × 18650 и USB-C',
    text: 'Контролер IP5306 заряджає акумулятори від USB-C і показує рівень чотирма світлодіодами.',
    stat: '≈8 год',
    statLabel: 'гри без дроту',
  },
  {
    id: 'open',
    kicker: '06 / Open Source',
    title: 'Відкрито до останнього гвинта',
    text: 'STEP-збірка, прошивка та схема шилда лежать у відкритому доступі. Друкується на будь-якому FDM-принтері.',
    stat: '157',
    statLabel: 'деталей у CAD',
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
    title: 'Верхня панель',
    subtitle: 'PETG, 3 мм · 13 гвинтів M3',
    text: 'Похила кришка тримає всі шість модулів і знімається цілком, без від’єднання дротів.',
    specs: ['Нахил 12°', 'Вставки M3 під паяння'],
    groups: { top: [0, 1.3, -0.15] },
  },
  {
    id: 'hatches',
    title: 'Модулі люків',
    subtitle: '6 × однаковий вузол',
    text: 'Стулка, рамка, вісь із кронштейнами, важіль, тяга й сервопривод SG90. Під стулкою кнопка та RGB-світлодіод у світловому колодязі.',
    specs: ['16 деталей у вузлі', 'Взаємозамінні'],
    groups: Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => [`hatch_${i}`, hatchOffset(i)])),
  },
  {
    id: 'display',
    title: 'Дисплей і керування',
    subtitle: 'LCD1602 I²C · Start · Buzzer',
    text: 'Синій символьний екран, кнопка старту та п’єзопищалка винесені на фронтальну грань, куди й дивиться гравець.',
    specs: ['Адреса I²C 0x27', 'П’єзо 85 дБ'],
    groups: { display: [-0.15, 0.1, 0.85], control: [0.35, 0.05, 0.75] },
  },
  {
    id: 'brain',
    title: 'Мозок',
    subtitle: 'Arduino Uno + шилд FlipTap',
    text: 'Шилд розводить 6 серво, 6 кнопок, 6 RGB та I²C на JST-роз’єми. Жодної макетки й «павутини» Dupont.',
    specs: ['ATmega328P · 16 МГц', '14 JST-роз’ємів'],
    groups: { brain: [0, -0.35, -0.9] },
  },
  {
    id: 'power',
    title: 'Живлення',
    subtitle: '2 × 18650 · IP5306 · USB-C',
    text: 'Два акумулятори в тримачі, контролер заряду й клавішний вимикач. Заряджання від будь-якого USB-C адаптера.',
    specs: ['5 В / 2.1 А', 'Індикація 4 LED'],
    groups: { power: [0.95, -0.35, 0.15] },
  },
  {
    id: 'shell',
    title: 'Корпус і проводка',
    subtitle: 'Body · 26 кабелів',
    text: 'Жорсткий короб із ребрами та ніжками. Кожен кабель промаркований і йде своїм каналом.',
    specs: ['303 × 148 × 265 мм', 'Друк без підтримок'],
    groups: { wiring: [-0.1, -0.55, 0.05], shell: [0, -0.95, 0] },
  },
];

export const SPECS: [string, string][] = [
  ['Габарити', '303 × 148 × 265 мм'],
  ['Контролер', 'Arduino Uno (ATmega328P)'],
  ['Приводи', '6 × SG90, 180°'],
  ['Підсвітка', '6 × RGB LED'],
  ['Дисплей', 'LCD1602, I²C'],
  ['Живлення', '2 × 18650, IP5306, USB-C'],
  ['Автономність', '≈ 8 годин'],
  ['Деталей у збірці', '157'],
];

export const LINKS = {
  github: 'https://github.com/sasaistomin/SiteForHakaton',
  docs: '#docs',
};
