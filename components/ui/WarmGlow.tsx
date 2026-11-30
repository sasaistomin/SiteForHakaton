/**
 * Мягкое тёплое свечение позади 3D-модели. Зафиксировано за всем контентом
 * (под Canvas с прозрачным фоном), медленно «дышит».
 */
export function WarmGlow() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="warm-glow absolute top-1/2 left-1/2 h-[95vmax] w-[95vmax] -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-paper to-transparent" />
    </div>
  );
}
