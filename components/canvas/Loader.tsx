'use client';

import { useProgress } from '@react-three/drei';

/**
 * Оверлей загрузки поверх холста: виден, пока грузится модель и компилируются шейдеры.
 * Это обычный DOM, а не <Html> внутри Canvas: тот падал с ошибкой removeChild, когда Suspense убирал его.
 */
export function Loader() {
  const { progress, active } = useProgress();
  const pct = Math.round(progress);
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center">
      <div className="flex w-56 flex-col items-center gap-3 text-ink" role="status" aria-label="Завантаження 3D-моделі">
        <span className="font-display text-4xl tabular-nums">{pct}%</span>
        <div className="h-px w-full bg-line">
          <div className="h-px bg-amber-deep transition-[width] duration-200" style={{ width: `${pct}%` }} />
        </div>
        <span className="label text-ink-soft">{active ? 'Завантажуємо меші та матеріали' : 'Підготовка сцени'}</span>
      </div>
    </div>
  );
}
