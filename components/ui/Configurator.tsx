'use client';

import dynamic from 'next/dynamic';
import { useId, useMemo, useState, type FormEvent } from 'react';
import { Check, Minus, Plus, ShieldCheck, Truck, Wrench } from 'lucide-react';
import { PRODUCT, SPECS } from '@/lib/content';
import { preloadModel } from '@/lib/preloadModel';

const Scene = dynamic(() => import('@/components/canvas/Scene').then((m) => m.Scene), { ssr: false });
const ConfiguratorProduct = dynamic(
  () => import('@/components/canvas/ConfiguratorProduct').then((m) => m.ConfiguratorProduct),
  { ssr: false },
);

const SHELLS = [
  { id: 'graphite', name: 'Графит', hex: '#1b1c20' },
  { id: 'bone', name: 'Кость', hex: '#d8d2c4' },
  { id: 'signal', name: 'Сигнальный синий', hex: '#2b45e0' },
  { id: 'olive', name: 'Олива', hex: '#4d5a3a' },
];
const ACCENTS = [
  { id: 'amber', name: 'Янтарь', hex: '#ffbf6b' },
  { id: 'red', name: 'Красный', hex: '#e0442b' },
  { id: 'mint', name: 'Мята', hex: '#7fe0b8' },
  { id: 'white', name: 'Белый', hex: '#f4f2ec' },
];
const EDITIONS = [
  { id: 'assembled', name: 'Собранный', note: 'Готов к игре из коробки', price: PRODUCT.price, icon: ShieldCheck },
  { id: 'kit', name: 'DIY-кит', note: 'Все детали + электроника, сборка ~3 ч', price: 8400, icon: Wrench },
];
const MAX_QTY = 10;
const rub = (n: number) => `${n.toLocaleString('ru-RU')} ₴`;

type Status = 'idle' | 'sending' | 'done';

export function Configurator() {
  preloadModel();
  const [shell, setShell] = useState(SHELLS[0]);
  const [accent, setAccent] = useState(ACCENTS[0]);
  const [edition, setEdition] = useState(EDITIONS[0]);
  const [qty, setQty] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<Status>('idle');
  const formId = useId();

  const shipping = qty >= 2 ? 0 : 590;
  const total = useMemo(() => edition.price * qty + shipping, [edition, qty, shipping]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const next: Record<string, string> = {};
    if (String(data.get('name') ?? '').trim().length < 2) next.name = 'Укажите имя';
    if (!/^\S+@\S+\.\S+$/.test(String(data.get('email') ?? ''))) next.email = 'Нужен корректный email';
    if (String(data.get('phone') ?? '').replace(/\D/g, '').length < 10) next.phone = 'Минимум 10 цифр';
    if (String(data.get('city') ?? '').trim().length < 2) next.city = 'Укажите город';
    setErrors(next);
    if (Object.keys(next).length) return;

    // TODO: подключить платёжный шлюз / API заказов
    setStatus('sending');
    setTimeout(() => setStatus('done'), 900);
  }

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-5 pt-24 pb-20 md:px-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12 lg:pt-28">
      {/* Превью */}
      <div className="relative h-[52svh] overflow-hidden rounded-3xl border border-ink/10 bg-paper-2/60 lg:sticky lg:top-24 lg:h-[calc(100svh-8rem)]">
        <div className="grid-paper absolute inset-0" aria-hidden />
        <div className="warm-glow absolute top-1/2 left-1/2 size-[120%] -translate-x-1/2 -translate-y-1/2" aria-hidden />
        <div className="absolute inset-0 cursor-grab active:cursor-grabbing">
          <Scene cameraPosition={[0, 1.4, 5.4]} fov={30} floorY={-0.75}>
            <ConfiguratorProduct shellColor={shell.hex} accentColor={accent.hex} />
          </Scene>
        </div>
        <div className="pointer-events-none absolute inset-x-5 bottom-5 flex items-end justify-between">
          <div>
            <p className="label text-ink-soft">Конфигурация</p>
            <p className="mt-1 font-display text-lg">
              {shell.name} · {accent.name}
            </p>
          </div>
          <p className="label text-ink-soft">Тяните, чтобы повернуть</p>
        </div>
      </div>

      {/* Карточка */}
      <div>
        <p className="label text-amber-deep">
          {PRODUCT.name} {PRODUCT.version} · предзаказ
        </p>
        <h1 className="mt-3 font-display text-4xl leading-tight font-semibold md:text-5xl">Соберите свой FlipTap</h1>
        <p className="mt-4 text-ink-soft">{PRODUCT.description}</p>

        <fieldset className="mt-10">
          <legend className="label text-ink-soft">Комплектация</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {EDITIONS.map((ed) => {
              const active = ed.id === edition.id;
              const Icon = ed.icon;
              return (
                <button
                  key={ed.id}
                  type="button"
                  onClick={() => setEdition(ed)}
                  aria-pressed={active}
                  className={`rounded-2xl border p-4 text-left transition-colors ${
                    active ? 'border-ink bg-ink text-paper' : 'border-ink/15 hover:border-ink/40'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Icon size={18} />
                    <span className="font-mono text-sm">{rub(ed.price)}</span>
                  </div>
                  <p className="mt-4 font-medium">{ed.name}</p>
                  <p className={`mt-1 text-sm ${active ? 'text-paper/65' : 'text-ink-soft'}`}>{ed.note}</p>
                </button>
              );
            })}
          </div>
        </fieldset>

        <Swatches label="Корпус и створки" items={SHELLS} value={shell} onChange={setShell} />
        <Swatches label="Колпачки кнопок" items={ACCENTS} value={accent} onChange={setAccent} />

        <div className="mt-8 flex items-center justify-between rounded-2xl border border-ink/15 p-4">
          <span className="label text-ink-soft">Количество</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
              disabled={qty <= 1}
              className="grid size-9 place-items-center rounded-full border border-ink/15 transition-colors hover:bg-ink hover:text-paper disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink"
              aria-label="Уменьшить"
            >
              <Minus size={16} />
            </button>
            <output className="w-10 text-center font-mono text-lg tabular-nums" aria-live="polite">
              {qty}
            </output>
            <button
              type="button"
              onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))}
              disabled={qty >= MAX_QTY}
              className="grid size-9 place-items-center rounded-full border border-ink/15 transition-colors hover:bg-ink hover:text-paper disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink"
              aria-label="Увеличить"
            >
              <Plus size={16} />
            </button>
          </div>
        </div>

        <details className="group mt-4 rounded-2xl border border-ink/15 p-4">
          <summary className="label flex cursor-pointer list-none items-center justify-between text-ink-soft">
            Характеристики <Plus size={14} className="transition-transform group-open:rotate-45" />
          </summary>
          <dl className="mt-4 divide-y divide-ink/10 text-sm">
            {SPECS.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2.5">
                <dt className="text-ink-soft">{k}</dt>
                <dd className="text-right">{v}</dd>
              </div>
            ))}
          </dl>
        </details>

        {status === 'done' ? (
          <div className="mt-8 rounded-2xl border border-amber/30 bg-surface p-6 text-ink" role="status">
            <div className="grid size-10 place-items-center rounded-full bg-amber text-black">
              <Check size={20} />
            </div>
            <p className="mt-4 font-display text-2xl">Заказ оформлен</p>
            <p className="mt-2 text-ink-soft">
              {qty} × {edition.name}, {shell.name} / {accent.name}. На сумму {rub(total)}. Мы пришлём подтверждение на почту.
            </p>
            <button type="button" onClick={() => setStatus('idle')} className="label mt-6 underline underline-offset-4">
              Оформить ещё один
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate className="mt-8 rounded-2xl border border-ink/15 p-5 md:p-6" aria-labelledby={`${formId}-t`}>
            <h2 id={`${formId}-t`} className="font-display text-xl">
              Доставка и контакты
            </h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field id={`${formId}-name`} name="name" label="Имя" autoComplete="name" error={errors.name} />
              <Field id={`${formId}-phone`} name="phone" label="Телефон" type="tel" autoComplete="tel" error={errors.phone} />
              <Field id={`${formId}-email`} name="email" label="Email" type="email" autoComplete="email" error={errors.email} className="sm:col-span-2" />
              <Field id={`${formId}-city`} name="city" label="Город" autoComplete="address-level2" error={errors.city} className="sm:col-span-2" />
            </div>

            <dl className="mt-6 space-y-2 border-t border-ink/10 pt-5 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-soft">
                  {edition.name} × {qty}
                </dt>
                <dd className="font-mono">{rub(edition.price * qty)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="flex items-center gap-2 text-ink-soft">
                  <Truck size={14} /> Доставка {qty >= 2 && <span className="text-amber-deep">· бесплатно от 2 шт.</span>}
                </dt>
                <dd className="font-mono">{shipping ? rub(shipping) : '0 ₴'}</dd>
              </div>
              <div className="flex items-baseline justify-between pt-2">
                <dt className="font-medium">Итого</dt>
                <dd className="font-display text-2xl tabular-nums">{rub(total)}</dd>
              </div>
            </dl>

            <button
              type="submit"
              disabled={status === 'sending'}
              className="mt-6 w-full rounded-full bg-amber py-4 font-medium text-black transition-colors hover:bg-amber-deep disabled:opacity-60"
            >
              {status === 'sending' ? 'Отправляем…' : `Оформить предзаказ · ${rub(total)}`}
            </button>
            <p className="mt-3 text-center text-xs text-ink-soft">Оплата после подтверждения. Отправка партиями раз в 2 недели.</p>
          </form>
        )}
      </div>
    </div>
  );
}

type Swatch = { id: string; name: string; hex: string };

function Swatches({ label, items, value, onChange }: { label: string; items: Swatch[]; value: Swatch; onChange: (s: Swatch) => void }) {
  return (
    <fieldset className="mt-8">
      <legend className="label flex w-full justify-between text-ink-soft">
        {label} <span className="text-ink">{value.name}</span>
      </legend>
      <div className="mt-3 flex gap-3">
        {items.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onChange(s)}
            aria-label={s.name}
            aria-pressed={s.id === value.id}
            className={`size-11 rounded-full border border-ink/20 ring-offset-2 ring-offset-paper transition-shadow ${
              s.id === value.id ? 'ring-2 ring-ink' : 'hover:ring-2 hover:ring-ink/30'
            }`}
            style={{ background: s.hex }}
          />
        ))}
      </div>
    </fieldset>
  );
}

type FieldProps = {
  id: string;
  name: string;
  label: string;
  type?: string;
  autoComplete?: string;
  error?: string;
  className?: string;
};

function Field({ id, name, label, type = 'text', autoComplete, error, className = '' }: FieldProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="label text-ink-soft">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        className={`mt-2 w-full rounded-xl border bg-paper px-4 py-3 outline-none transition-colors focus:border-ink ${
          error ? 'border-amber-deep' : 'border-ink/15'
        }`}
      />
      {error && (
        <p id={`${id}-err`} className="mt-1.5 text-xs text-amber-deep">
          {error}
        </p>
      )}
    </div>
  );
}
