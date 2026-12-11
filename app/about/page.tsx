import type { Metadata } from 'next';
import { AboutExperience } from '@/components/ui/AboutExperience';
import { Footer } from '@/components/ui/Footer';

export const metadata: Metadata = { title: 'Що це?' };

const BOM: [string, string][] = [
  ['Сервоприводи SG90', '6'],
  ['Кнопки з ковпачками', '6 + Start'],
  ['RGB-світлодіоди', '6'],
  ['Arduino Uno + шилд', '1'],
  ['LCD1602 I²C', '1'],
  ['Акумулятори 18650', '2'],
  ['Контролер IP5306', '1'],
  ['Кабелі', '26'],
  ['Гвинти M3', '31'],
];

export default function AboutPage() {
  return (
    <>
      <AboutExperience />
      <section className="mx-auto max-w-7xl px-5 py-24 md:px-8">
        <div className="grid gap-12 md:grid-cols-[1fr_1.4fr]">
          <div>
            <p className="label text-amber-deep">Специфікація</p>
            <h2 className="mt-4 font-display text-4xl leading-tight font-semibold">Відомість покупних виробів</h2>
            <p className="mt-5 max-w-sm text-ink-soft">
              Усе, крім друкованих деталей, купується в будь-якому магазині електроніки. Повний BOM лежить у репозиторії.
            </p>
          </div>
          <dl className="divide-y divide-ink/10 border-y border-ink/10">
            {BOM.map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between py-4">
                <dt>{k}</dt>
                <dd className="font-mono text-sm tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <Footer />
    </>
  );
}
