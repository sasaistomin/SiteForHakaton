'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';

const NAV = [
  { href: '/', label: 'Главная' },
  { href: '/about', label: 'Что это?' },
  { href: '/buy', label: 'Купить' },
  { href: '/play', label: 'Играть' },
  { href: '/opensource', label: 'Open Source' },
];

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-8">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="FlipTap — на главную">
          <span className="grid size-7 grid-cols-2 gap-[3px] rounded-[5px] bg-ink p-[5px]">
            {[0, 1, 2, 3].map((i) => (
              <span
                key={i}
                className={`rounded-[1.5px] transition-colors duration-300 ${i === 1 ? 'bg-amber' : 'bg-paper/80 group-hover:bg-amber'}`}
              />
            ))}
          </span>
          <span className="font-display text-sm font-semibold tracking-tight">FLIPTAP</span>
        </Link>

        <nav className="hidden items-center gap-1 rounded-full border border-ink/10 bg-paper/70 p-1 backdrop-blur-md md:flex">
          {NAV.map((item) => {
            const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`rounded-full px-4 py-1.5 text-sm transition-colors ${
                  active ? 'bg-ink text-paper' : 'text-ink-soft hover:text-ink'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/buy"
          className="hidden rounded-full bg-amber px-4 py-2 text-sm font-medium text-black transition-colors hover:bg-amber-deep md:inline-block"
        >
          Предзаказ
        </Link>

        <button
          type="button"
          className="grid size-10 place-items-center rounded-full border border-ink/15 bg-paper/80 backdrop-blur md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {open && (
        <nav className="mx-4 rounded-2xl border border-ink/10 bg-paper/95 p-2 shadow-xl backdrop-blur-md md:hidden">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`block rounded-xl px-4 py-3 font-display text-lg ${
                pathname === item.href ? 'bg-ink text-paper' : 'text-ink'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
