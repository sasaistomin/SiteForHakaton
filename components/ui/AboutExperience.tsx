'use client';

import dynamic from 'next/dynamic';
import { useRef } from 'react';
import { EXPLODE_STAGES } from '@/lib/content';
import { EXPLODE_OUTRO, stageWindow } from '@/lib/explode';
import { gsap, useGSAP } from '@/lib/gsap';
import { useScrollProgress } from '@/hooks/useScrollProgress';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { preloadModel } from '@/lib/preloadModel';
import { WarmGlow } from './WarmGlow';

const Scene = dynamic(() => import('@/components/canvas/Scene').then((m) => m.Scene), { ssr: false });
const ExplodedProduct = dynamic(() => import('@/components/canvas/ExplodedProduct').then((m) => m.ExplodedProduct), {
  ssr: false,
});

/** Длина таймлайна GSAP = 1, поэтому окна этапов совпадают с прогрессом в 3D-слое. */
export function AboutExperience({ modelPath }: { modelPath?: string }) {
  preloadModel(modelPath);
  const container = useRef<HTMLElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  const outro = useRef<HTMLDivElement>(null);
  const callouts = useRef<(HTMLElement | null)[]>([]);
  const ticks = useRef<(HTMLLIElement | null)[]>([]);
  const progress = useScrollProgress(container);
  const isMobile = useIsMobile();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add({ desktop: '(min-width: 768px)', mobile: '(max-width: 767px)' }, (ctx) => {
        const desktop = ctx.conditions?.desktop;
        const tl = gsap.timeline({
          scrollTrigger: { trigger: container.current, start: 'top top', end: 'bottom bottom', scrub: 0.6 },
        });
        tl.set({}, {}, 1); // фиксируем длительность = 1
        tl.to(intro.current, { autoAlpha: 0, y: -30, duration: 0.04 }, 0.03);

        callouts.current.forEach((el, i) => {
          if (!el) return;
          const [a, b] = stageWindow(i);
          const dir = i % 2 === 0 ? -1 : 1;
          const from = desktop ? { x: dir * 60 } : { y: 40 };
          tl.fromTo(el, { autoAlpha: 0, x: 0, y: 0, ...from }, { autoAlpha: 1, x: 0, y: 0, duration: 0.03, ease: 'power2.out' }, a + 0.005);
          tl.to(el, { autoAlpha: 0, duration: 0.025, ease: 'power2.in' }, b - 0.02);
          const tick = ticks.current[i];
          if (tick) tl.to(tick, { '--fill': 1, duration: b - a, ease: 'none' }, a);
        });

        tl.fromTo(outro.current, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.04 }, 1 - EXPLODE_OUTRO + 0.02);
      });
      return () => mm.revert();
    },
    { scope: container },
  );

  return (
    <section ref={container} className="relative h-[900vh]" aria-label="Взрыв-схема">
      <div className="sticky top-0 h-svh overflow-hidden">
        <WarmGlow />
        <div className="grid-paper absolute inset-0" aria-hidden />

        <div className="pointer-events-none absolute inset-0 max-md:bottom-[30%]">
          <Scene cameraPosition={[2.1, 2.1, 4.1]} floorY={null} fov={isMobile ? 34 : 30}>
            <ExplodedProduct progress={progress} modelPath={modelPath} compact={isMobile} />
          </Scene>
        </div>

        <div ref={intro} className="absolute inset-x-0 bottom-0 px-5 pb-12 md:px-8 md:pb-16">
          <div className="mx-auto max-w-7xl">
            <p className="label text-amber-deep">Что это?</p>
            <h1 className="mt-4 max-w-3xl font-display text-[clamp(2rem,5vw,4.25rem)] leading-[0.98] font-semibold tracking-tight">
              Игровая коробка, которую можно разобрать до винтика
            </h1>
            <p className="mt-5 max-w-xl text-ink-soft">
              Шесть модулей, мозг на Arduino, автономное питание. Прокрутите вниз, и FlipTap разложится на узлы.
            </p>
          </div>
        </div>

        {EXPLODE_STAGES.map((s, i) => (
          <article
            key={s.id}
            ref={(el) => void (callouts.current[i] = el)}
            className={`invisible absolute inset-x-4 bottom-5 rounded-2xl border border-ink/10 bg-paper p-5
              md:inset-x-auto md:bottom-auto md:top-1/2 md:w-[340px] md:-translate-y-1/2 md:p-6
              ${i % 2 === 0 ? 'md:left-8 lg:left-14' : 'md:right-8 lg:right-14'}`}
          >
            <div className="flex items-center gap-3">
              <span className="grid size-7 place-items-center rounded-full bg-amber font-mono text-[11px] font-semibold text-black">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="label text-ink-soft">{s.subtitle}</span>
            </div>
            <h2 className="mt-4 font-display text-2xl leading-tight font-medium">{s.title}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{s.text}</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {s.specs.map((spec) => (
                <li key={spec} className="rounded-full border border-ink/15 px-3 py-1 font-mono text-xs">
                  {spec}
                </li>
              ))}
            </ul>
          </article>
        ))}

        <div
          ref={outro}
          className="invisible absolute inset-x-4 bottom-5 rounded-2xl border border-amber/30 bg-surface p-5 text-ink md:inset-x-auto md:bottom-auto md:top-1/2 md:right-8 md:w-[300px] md:-translate-y-1/2 md:p-6 lg:right-14"
        >
          <p className="label text-amber">Полная разборка</p>
          <p className="mt-3 font-display text-2xl leading-tight font-semibold">13 узлов · 157 деталей · 0 клея</p>
          <p className="mt-3 text-sm text-ink-soft">Всё собирается обратно на винтах M3 и JST-разъёмах.</p>
        </div>

        {/* Индикатор этапов */}
        <ol className="absolute top-1/2 right-3 hidden -translate-y-1/2 flex-col gap-2 xl:flex" aria-hidden>
          {EXPLODE_STAGES.map((s, i) => (
            <li
              key={s.id}
              ref={(el) => void (ticks.current[i] = el)}
              style={{ '--fill': 0 } as React.CSSProperties}
              className="relative h-10 w-[3px] overflow-hidden rounded-full bg-ink/10"
            >
              <span className="absolute inset-x-0 top-0 h-full origin-top scale-y-[var(--fill)] bg-ink" />
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
