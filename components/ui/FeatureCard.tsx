import { forwardRef } from 'react';
import type { Feature } from '@/lib/content';

export const FeatureCard = forwardRef<HTMLElement, { feature: Feature; side: 'left' | 'right' }>(function FeatureCard(
  { feature, side },
  ref,
) {
  return (
    <article
      ref={ref}
      data-side={side}
      className={`invisible absolute inset-x-4 bottom-6 rounded-2xl border border-ink/10 bg-paper/85 p-5 shadow-[0_20px_60px_-30px_rgb(18_19_22/0.5)] backdrop-blur-md
        md:inset-x-auto md:bottom-auto md:top-1/2 md:w-[360px] md:-translate-y-1/2 md:p-7
        ${side === 'left' ? 'md:left-8 lg:left-16' : 'md:right-8 lg:right-16'}`}
    >
      <p className="label text-amber-deep">{feature.kicker}</p>
      <h3 className="mt-3 font-display text-xl leading-tight font-medium md:text-2xl">{feature.title}</h3>
      <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{feature.text}</p>
      <div className="mt-5 flex items-baseline gap-3 border-t border-ink/10 pt-4">
        <span className="font-display text-3xl font-semibold tabular-nums">{feature.stat}</span>
        <span className="label text-ink-soft">{feature.statLabel}</span>
      </div>
    </article>
  );
});
