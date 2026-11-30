'use client';

import { useRef, type RefObject } from 'react';
import { ScrollTrigger, useGSAP } from '@/lib/gsap';

export type ProgressRef = { current: number };

/**
 * Привязывает ScrollTrigger к элементу-контейнеру и пишет прогресс скролла (0…1)
 * в мутабельный ref. Canvas читает его в useFrame и сглаживает через damp/lerp —
 * без ре-рендеров React на каждый кадр.
 */
export function useScrollProgress(trigger: RefObject<HTMLElement | null>) {
  const progress = useRef(0) as ProgressRef;

  useGSAP(
    () => {
      if (!trigger.current) return;
      const st = ScrollTrigger.create({
        trigger: trigger.current,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          progress.current = self.progress;
        },
      });
      progress.current = st.progress;
    },
    { scope: trigger },
  );

  return progress;
}
