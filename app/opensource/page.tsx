import type { Metadata } from 'next';
import { DownloadIcon } from '@/components/ui/icons';
import { Footer } from '@/components/ui/Footer';
import { LINKS, PRODUCT, SPECS } from '@/lib/content';

export const metadata: Metadata = { title: 'Open Source' };

const DOWNLOADS = [
  {
    title: 'Сборка STEP',
    desc: 'Полная CAD-сборка: 157 деталей с именами и цветами. Открывается во FreeCAD, Fusion, SolidWorks, Onshape.',
    file: '/downloads/fliptap-v3.step',
    meta: 'STEP AP214 · 12.5 МБ',
  },
  {
    title: '3D-модель GLB',
    desc: 'Облегчённая модель для веба и AR. Узлы сгруппированы так же, как во взрыв-схеме на сайте.',
    file: '/downloads/fliptap-v3.glb',
    meta: 'glTF 2.0 · meshopt · 1.8 МБ',
  },
];

const REPO_ITEMS = [
  { title: 'Прошивка', desc: 'Скетч Arduino: игровые режимы, драйвер люков, LCD-меню.', path: 'firmware/' },
  { title: 'Шилд', desc: 'Схема и разводка платы-шилда для Arduino Uno.', path: 'hardware/shield/' },
  { title: 'STL для печати', desc: 'Печатные детали с рекомендуемыми профилями слайсера.', path: 'hardware/stl/' },
];

const DOCS = [
  ['Быстрый старт', 'Прошить плату и запустить первую игру за 10 минут'],
  ['Руководство по сборке', 'Пошагово: от корпуса до калибровки сервоприводов'],
  ['API прошивки', 'Как написать свой игровой режим: люки, свет, кнопки, звук'],
  ['Распиновка шилда', 'Какой JST-разъём куда идёт и на каком пине'],
];

const PINOUT: [string, string][] = [
  ['Servo 1–6', 'D3, D5, D6, D9, D10, D11'],
  ['Кнопки 1–6', 'D2, D4, D7, D8, D12, D13'],
  ['RGB LED (data)', 'A0'],
  ['Buzzer', 'A1'],
  ['Start', 'A2'],
  ['LCD I²C', 'A4 (SDA), A5 (SCL)'],
];

export default function OpenSourcePage() {
  return (
    <>
      <section className="grid-paper border-b border-ink/10">
        <div className="mx-auto max-w-7xl px-5 pt-32 pb-16 md:px-8 md:pt-40 md:pb-24">
          <p className="label text-amber-deep">Open Source Hardware</p>
          <h1 className="mt-4 max-w-4xl font-display text-[clamp(2.2rem,6vw,4.75rem)] leading-[0.96] font-semibold tracking-tight">
            Берите, печатайте, меняйте.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-ink-soft">
            {PRODUCT.name} открыт целиком: CAD-сборка, прошивка, схема шилда и документация. Форкайте и присылайте
            свои игровые режимы.
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <a
              href={LINKS.github}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 font-medium text-paper transition-colors hover:bg-amber"
            >
              Репозиторий на GitHub
            </a>
            <a
              href="#docs"
              className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-6 py-3 transition-colors hover:border-ink"
            >
              Документация
            </a>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 md:px-8">
        <div className="flex items-end justify-between gap-6">
          <h2 className="font-display text-3xl font-semibold">Файлы</h2>
          <p className="label text-ink-soft">Ревизия {PRODUCT.version}</p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {DOWNLOADS.map((d) => (
            <a
              key={d.file}
              href={d.file}
              download
              className="group flex flex-col justify-between rounded-2xl border border-ink/15 bg-paper p-6 transition-colors hover:border-ink hover:bg-ink hover:text-paper"
            >
              <div>
                <div className="flex items-center justify-between gap-4">
                  <p className="font-display text-xl">{d.title}</p>
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-amber text-black">
                    <DownloadIcon size={18} />
                  </span>
                </div>
                <p className="mt-2 text-sm text-ink-soft group-hover:text-paper/70">{d.desc}</p>
                <p className="label mt-5 text-ink-soft group-hover:text-amber">{d.meta}</p>
              </div>
            </a>
          ))}
        </div>

        <ul className="mt-12 divide-y divide-ink/10 border-y border-ink/10">
          {REPO_ITEMS.map((r) => (
            <li key={r.path}>
              <a
                href={LINKS.github}
                target="_blank"
                rel="noreferrer"
                className="group grid gap-1 py-5 md:grid-cols-[14rem_1fr_auto] md:items-baseline md:gap-6"
              >
                <span className="font-medium transition-colors group-hover:text-amber">{r.title}</span>
                <span className="text-sm text-ink-soft">{r.desc}</span>
                <span className="font-mono text-xs text-ink-soft">{r.path}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section id="docs" className="scroll-mt-24 border-y border-ink/10 bg-paper-2">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 md:grid-cols-2 md:px-8">
          <div>
            <h2 className="font-display text-3xl font-semibold">Документация</h2>
            <ul className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
              {DOCS.map(([title, desc]) => (
                <li key={title}>
                  <a href={LINKS.github} target="_blank" rel="noreferrer" className="group block py-5">
                    <span>
                      <span className="block font-medium transition-colors group-hover:text-amber">{title}</span>
                      <span className="mt-1 block text-sm text-ink-soft">{desc}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="font-display text-3xl font-semibold">Распиновка шилда</h2>
            <div className="mt-8 overflow-hidden rounded-2xl border border-ink/10 bg-surface p-6 font-mono text-sm text-ink">
              <p className="text-ink-soft">{'// fliptap/pins.h'}</p>
              <table className="mt-4 w-full">
                <tbody>
                  {PINOUT.map(([k, v]) => (
                    <tr key={k} className="align-top">
                      <td className="py-1.5 pr-6 text-amber">{k}</td>
                      <td className="py-1.5 text-ink/85">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-20 md:px-8">
        <div className="grid gap-12 md:grid-cols-[1fr_1.3fr]">
          <div>
            <h2 className="font-display text-3xl font-semibold">Спецификации проекта</h2>
            <div className="mt-8 space-y-4 text-sm">
              <p>
                <span>
                  <span className="font-medium">Лицензии.</span>{' '}
                  <span className="text-ink-soft">Железо: CERN-OHL-S v2. Прошивка: MIT. Документация: CC BY-SA 4.0.</span>
                </span>
              </p>
              <p>
                <span>
                  <span className="font-medium">Контрибьюции.</span>{' '}
                  <span className="text-ink-soft">Новые игровые режимы, модификации корпуса и переводы документации приветствуются.</span>
                </span>
              </p>
            </div>
          </div>
          <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-ink/10 bg-ink/10 sm:grid-cols-2">
            {SPECS.map(([k, v]) => (
              <div key={k} className="bg-paper p-5">
                <dt className="label text-ink-soft">{k}</dt>
                <dd className="mt-2">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <Footer />
    </>
  );
}
