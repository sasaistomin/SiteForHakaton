'use client';

import { useLayoutEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

type Props = {
  /** Вертикальный FOV для «эталонного» соотношения сторон */
  fov?: number;
  /** Соотношение сторон, при котором применяется `fov` без коррекции */
  referenceAspect?: number;
  maxFov?: number;
};

/**
 * Адаптивный угол обзора: на узких (портретных) экранах увеличивает вертикальный FOV
 * так, чтобы сохранялся горизонтальный охват — модель не обрезается по бокам.
 */
export function AdaptiveCamera({ fov = 30, referenceAspect = 1.6, maxFov = 62 }: Props) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const { width, height } = useThree((s) => s.size);

  useLayoutEffect(() => {
    const aspect = width / Math.max(height, 1);
    let next = fov;
    if (aspect < referenceAspect) {
      const hFov = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov) / 2) * referenceAspect);
      next = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hFov / 2) / aspect));
    }
    camera.fov = Math.min(next, maxFov);
    camera.updateProjectionMatrix();
  }, [camera, width, height, fov, referenceAspect, maxFov]);

  return null;
}
