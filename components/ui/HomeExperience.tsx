'use client';

import dynamic from 'next/dynamic';
import { useRef } from 'react';
import { ArrowDown } from 'lucide-react';
import { FEATURES, PRODUCT } from '@/lib/content';
import { gsap, useGSAP } from '@/lib/gsap';
import { useScrollProgress } from '@/hooks/useScrollProgress';
import { useIsMobile } from '@/hooks/useMediaQuery';
import { preloadModel } from '@/lib/preloadModel';
import { FeatureCard } from './FeatureCard';

// 3D-слой грузится только на клиенте
const Scene = dynamic(() => import('@/components/canvas/Scene').then((m) => m.Scene), { ssr: false });
const RotatingProduct = dynamic(() => import('@/components/canvas/RotatingProduct').then((m) => m.RotatingProduct), {
  ssr: false,
});

export function HomeExperience({ modelPath }: { modelPath?: string }) {
  preloadModel(modelPath);
  const container = useRef<HTMLElement>(null);
  const hero = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const cards = useRef<(HTMLElement | null)[]>([]);
  const progress = useScrollProgress(container);
  const isMobile = useIsMobile();

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add({ desktop: '(min-width: 768px)', mobile: '(max-width: 767px)' }, (ctx) => {
        const desktop = ctx.conditions?.desktop;
        const tl = gsap.timeline({
          defaults: { ease: 'power2.out' },
          scrollTrigger: {
            trigger: container.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.8,
            onUpdate: (self) => {
              const time = self.progress * tl.duration();
              const idx = Math.max(0, Math.min(FEATURES.length, Math.floor((time - 1.2) / 2) + 1));
              if (counter.current) counter.current.textContent = String(idx).padStart(2, '0');
            },
          },
        });

        tl.to(hero.current, { autoAlpha: 0, y: -40, duration: 0.7 }, 0.3);

        cards.current.forEach((card, i) => {
          if (!card) return;
          const dir = card.dataset.side === 'left' ? -1 : 1;
          const from = desktop ? { x: dir * 70, y: 0 } : { x: 0, y: 50 };
          const at = 1.2 + i * 2;
          tl.fromTo(card, { autoAlpha: 0, ...from }, { autoAlpha: 1, x: 0, y: 0, duration: 0.6 }, at);
          if (i < cards.current.length - 1) {
            tl.to(card, { autoAlpha: 0, x: desktop ? -dir * 30 : 0, y: desktop ? 0 : -30, duration: 0.5, ease: 'power2.in' }, at + 1.45);
          }
        });

        tl.fromTo(bar.current, { scaleX: 0 }, { scaleX: 1, ease: 'none', duration: tl.duration() + 0.6 }, 0);
      });
      return () => mm.revert();
    },
    { scope: container },
  );

  return (
    <section ref={container} className="relative h-[700vh]" aria-label="Обзор продукта">
      <div className="sticky top-0 h-svh overflow-hidden">
        <div className="grid-paper absolute inset-0" aria-hidden />
        <div
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-display text-[17vw] leading-none font-bold tracking-tighter text-ink/[0.04] select-none"
          aria-hidden
        >
          FLIPTAP
        </div>

        {/* 3D-слой */}
        <div className="pointer-events-none absolute inset-0">
          <Scene cameraPosition={[0, 1.5, isMobile ? 6.6 : 7]} floorY={isMobile ? -0.25 : -0.62}>
            <RotatingProduct progress={progress} modelPath={modelPath} offsetY={isMobile ? 0.38 : 0.12} />
          </Scene>
        </div>

        {/* UI-слой */}
        <div ref={hero} className="absolute inset-x-0 bottom-0 px-5 pb-10 md:px-8 md:pb-14">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <p className="label text-amber-deep">
                {PRODUCT.name} {PRODUCT.version} · открытое железо
              </p>
              <h1 className="mt-4 font-display text-[clamp(2rem,4.2vw,3.75rem)] leading-[0.98] font-semibold tracking-tight">
                {PRODUCT.tagline}
              </h1>
            </div>
            <div className="max-w-sm">
              <p className="text-ink-soft">{PRODUCT.description}</p>
              <p className="label mt-5 flex items-center gap-2 text-ink">
                <ArrowDown size={14} className="animate-bounce" /> Листайте, чтобы покрутить
              </p>
            </div>
          </div>
        </div>

        {FEATURES.map((f, i) => (
          <FeatureCard
            key={f.id}
            feature={f}
            side={i % 2 === 0 ? 'left' : 'right'}
            ref={(el) => void (cards.current[i] = el)}
          />
        ))}

        <div className="absolute inset-x-5 top-20 flex items-center gap-4 md:inset-x-8 md:top-auto md:bottom-6 md:mx-auto md:max-w-7xl">
          <span className="label tabular-nums text-ink-soft">
            <span ref={counter}>00</span> / {String(FEATURES.length).padStart(2, '0')}
          </span>
          <div className="h-px flex-1 bg-ink/15">
            <div ref={bar} className="h-px origin-left scale-x-0 bg-ink" />
          </div>
        </div>
      </div>
    </section>
  );
}
