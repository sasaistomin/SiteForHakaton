'use client';

import { forwardRef } from 'react';
import type { ThreeElements } from '@react-three/fiber';
import * as THREE from 'three';
import { MODEL_PATH } from '@/lib/content';
import { useProductModel } from '@/hooks/useProductModel';

type Props = ThreeElements['group'] & { modelPath?: string };

/** Статичная модель продукта. Проп `modelPath` позволяет подставить любую .glb/.gltf. */
export const ProductModel = forwardRef<THREE.Group, Props>(function ProductModel(
  { modelPath = MODEL_PATH, ...props },
  ref,
) {
  const { scene } = useProductModel(modelPath);
  return (
    <group ref={ref} {...props}>
      <primitive object={scene} />
    </group>
  );
});
