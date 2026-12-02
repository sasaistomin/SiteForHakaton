/** Мягкое тёплое свечение позади 3D-модели. Лежит внутри секции с холстом, под текст страниц не заходит. */
export function WarmGlow() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="warm-glow absolute top-1/2 left-1/2 h-[95vmax] w-[95vmax] -translate-x-1/2 -translate-y-1/2" />
    </div>
  );
}
