'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useReducedMotion } from '@/hooks/useMediaQuery';
import type { ProgressRef } from '@/hooks/useScrollProgress';
import { frameStep } from '@/lib/motion';
import { ProductModel } from './ProductModel';

type Props = {
  progress: ProgressRef;
  modelPath?: string;
  /** Полных оборотов по Y за весь скролл */
  turns?: number;
  /** Смещение по Y (на мобильных модель поднимается над карточками) */
  offsetY?: number;
};

const { damp } = THREE.MathUtils;

/**
 * Модель на главной: ScrollTrigger задаёт целевой прогресс, а здесь, в rAF (useFrame),
 * вращение по Y и X плавно догоняет цель через экспоненциальный lerp (damp) —
 * движение не зависит от FPS и не дёргается при резком скролле. Сглаживание одно:
 * скролл уже сглажен Lenis, вторая ступень только добавляла задержку.
 */
export function RotatingProduct({ progress, modelPath, turns = 1, offsetY = 0 }: Props) {
  const ref = useRef<THREE.Group>(null);
  const reduced = useReducedMotion();

  useFrame((state, delta) => {
    const g = ref.current;
    if (!g) return;
    const dt = frameStep(delta);
    const p = progress.current;
    const t = state.clock.elapsedTime;

    const targetY = -0.55 + p * Math.PI * 2 * turns;
    // Наклон по X: «кивок» вперёд в середине пути, чтобы показать верхнюю панель
    const targetX = 0.12 + Math.sin(p * Math.PI) * 0.42;

    g.rotation.y = damp(g.rotation.y, targetY, 7, dt);
    g.rotation.x = damp(g.rotation.x, targetX, 7, dt);
    g.position.y = damp(g.position.y, offsetY + (reduced ? 0 : Math.sin(t * 0.8) * 0.03), 4, dt);
  });

  return <ProductModel ref={ref} modelPath={modelPath} rotation={[0.12, -0.55, 0]} />;
}
