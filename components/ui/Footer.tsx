import Link from 'next/link';
import { PRODUCT } from '@/lib/content';

export function Footer() {
  return (
    <footer className="border-t border-ink/10">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-10 md:flex-row md:items-center md:justify-between md:px-8">
        <p className="label text-ink-soft">
          {PRODUCT.name} {PRODUCT.version} · Открытое железо
        </p>
        <div className="flex gap-6 text-sm text-ink-soft">
          <Link href="/about" className="hover:text-ink">Устройство</Link>
          <Link href="/buy" className="hover:text-ink">Купить</Link>
          <Link href="/opensource" className="hover:text-ink">Исходники</Link>
        </div>
      </div>
    </footer>
  );
}
