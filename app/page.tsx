import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { HomeExperience } from '@/components/ui/HomeExperience';
import { Footer } from '@/components/ui/Footer';
import { PRODUCT, SPECS } from '@/lib/content';

export default function HomePage() {
  return (
    <>
      <HomeExperience />

      <section className="border-t border-ink/10 bg-surface/70 backdrop-blur-sm">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-24 md:grid-cols-2 md:px-8 md:py-32">
          <div>
            <p className="label text-amber">Что внутри</p>
            <h2 className="mt-4 font-display text-4xl leading-tight font-semibold md:text-5xl">
              157 деталей. Ни одного секрета.
            </h2>
            <p className="mt-6 max-w-md text-ink-soft">
              Разберите {PRODUCT.name} прямо в браузере: каждый узел отъезжает от корпуса, а рядом — что это и зачем.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-full bg-amber px-6 py-3 font-medium text-black transition-colors hover:bg-ink"
              >
                Смотреть взрыв-схему <ArrowUpRight size={18} />
              </Link>
              <Link
                href="/buy"
                className="inline-flex items-center gap-2 rounded-full border border-ink/25 px-6 py-3 transition-colors hover:border-ink"
              >
                Купить · {PRODUCT.price.toLocaleString('ru-RU')} ₴
              </Link>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-px self-end overflow-hidden rounded-2xl bg-ink/10">
            {SPECS.slice(0, 6).map(([k, v]) => (
              <div key={k} className="bg-surface p-5">
                <dt className="label text-ink-soft">{k}</dt>
                <dd className="mt-2 text-sm">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
      <Footer />
    </>
  );
}
