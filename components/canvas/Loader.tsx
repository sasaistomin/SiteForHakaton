'use client';

import { Html, useProgress } from '@react-three/drei';

/** Оверлей загрузки внутри Canvas — показывается, пока Suspense ждёт меши. */
export function Loader() {
  const { progress, item } = useProgress();
  const pct = Math.round(progress);
  return (
    <Html center zIndexRange={[20, 0]}>
      <div className="flex w-56 flex-col items-center gap-3 text-ink" role="status" aria-live="polite">
        <span className="font-display text-4xl tabular-nums">{pct}%</span>
        <div className="h-px w-full bg-line">
          <div className="h-px bg-amber-deep transition-[width] duration-200" style={{ width: `${pct}%` }} />
        </div>
        <span className="label text-ink-soft">
          {item ? 'Загружаем меши и материалы' : 'Подготовка сцены'}
        </span>
      </div>
    </Html>
  );
}
