'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { PresentationControls } from '@react-three/drei';
import * as THREE from 'three';
import { MODEL_PATH } from '@/lib/content';
import { useProductModel } from '@/hooks/useProductModel';

type Props = {
  shellColor: string;
  accentColor: string;
  modelPath?: string;
};

const SHELL = /^(Body|Top_Panel|Shutter_\d|Mech_Cover_\d)$/;
const ACCENT = /^(Button_Cap_\d|Start_Cap)$/;

/** Модель в конфигураторе: перекрашивание корпуса и колпачков с плавным переходом цвета. */
export function ConfiguratorProduct({ shellColor, accentColor, modelPath = MODEL_PATH }: Props) {
  const { scene } = useProductModel(modelPath, { cloneMaterials: true });
  const spin = useRef<THREE.Group>(null);

  const targets = useMemo(() => {
    const shell: THREE.MeshStandardMaterial[] = [];
    const accent: THREE.MeshStandardMaterial[] = [];
    // Узел детали может быть Mesh (один примитив) или Group из нескольких Mesh
    scene.traverse((node) => {
      const bucket = SHELL.test(node.name) ? shell : ACCENT.test(node.name) ? accent : null;
      if (!bucket) return;
      node.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) bucket.push(mesh.material as THREE.MeshStandardMaterial);
      });
    });
    return { shell, accent };
  }, [scene]);

  const shellTarget = useMemo(() => new THREE.Color(shellColor), [shellColor]);
  const accentTarget = useMemo(() => new THREE.Color(accentColor), [accentColor]);

  useFrame((_, delta) => {
    const k = 1 - Math.exp(-6 * Math.min(delta, 1 / 30));
    for (const m of targets.shell) m.color.lerp(shellTarget, k);
    for (const m of targets.accent) m.color.lerp(accentTarget, k);
    if (spin.current) spin.current.rotation.y += delta * 0.12;
  });

  return (
    <PresentationControls
      snap
      rotation={[0.35, -0.6, 0]}
      polar={[-0.2, 0.4]}
      azimuth={[-Infinity, Infinity]}
    >
      <group ref={spin}>
        <primitive object={scene} />
      </group>
    </PresentationControls>
  );
}
