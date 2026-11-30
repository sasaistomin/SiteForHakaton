'use client';

import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { EXPLODE_STAGES, MODEL_PATH } from '@/lib/content';
import type { ProgressRef } from '@/hooks/useScrollProgress';
import { useProductModel } from '@/hooks/useProductModel';
import { stageWindow } from '@/lib/explode';

type Props = {
  progress: ProgressRef;
  modelPath?: string;
  compact?: boolean;
};

const { damp, clamp, smootherstep } = THREE.MathUtils;
const SUB_SPREAD = 0.075; // шаг разлёта деталей внутри модуля люка

type SubPart = { mesh: THREE.Object3D; base: THREE.Vector3; rank: number };

/**
 * Взрыв-схема. Каждый этап из EXPLODE_STAGES двигает свои узлы (mesh.position)
 * от центра по заданному вектору; внутри модулей люков отдельные детали ещё и
 * расслаиваются по вертикали. Все значения сглаживаются damp() в rAF.
 */
export function ExplodedProduct({ progress, modelPath = MODEL_PATH, compact = false }: Props) {
  const { scene, groups } = useProductModel(modelPath);
  const root = useRef<THREE.Group>(null);
  const smooth = useRef(0);
  const camera = useThree((s) => s.camera);
  const markers = useRef<(HTMLDivElement | null)[]>([]);
  const anchors = useRef<(THREE.Group | null)[]>([]);
  // Последнее состояние меток — пишем в DOM только при изменении, а не каждый кадр
  const markerState = useRef<string[]>([]);

  // Детали внутри модулей люков, упорядоченные по высоте — для послойного разлёта
  const subParts = useMemo(() => {
    const map = new Map<string, SubPart[]>();
    const box = new THREE.Box3();
    groups.forEach((g, name) => {
      if (!name.startsWith('hatch_')) return;
      const items = g.object.children.map((mesh) => ({
        mesh,
        base: mesh.position.clone(),
        y: box.setFromObject(mesh).getCenter(new THREE.Vector3()).y,
      }));
      const sorted = [...items].sort((a, b) => a.y - b.y);
      const mid = (sorted.length - 1) / 2;
      map.set(
        name,
        items.map((it) => ({ mesh: it.mesh, base: it.base, rank: sorted.indexOf(it) - mid })),
      );
    });
    return map;
  }, [groups]);

  const stages = useMemo(
    () =>
      EXPLODE_STAGES.map((stage, i) => ({
        ...stage,
        window: stageWindow(i),
        vectors: Object.entries(stage.groups).map(([name, v]) => [name, new THREE.Vector3(...v)] as const),
        anchorGroup: Object.keys(stage.groups)[0],
      })),
    [],
  );

  const tmp = useMemo(() => new THREE.Vector3(), []);
  const camTarget = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 30);
    smooth.current = damp(smooth.current, progress.current, 5, dt);
    const p = smooth.current;

    let maxT = 0;
    stages.forEach((stage, i) => {
      const [a, b] = stage.window;
      const t = smootherstep(p, a, a + (b - a) * 0.75);
      maxT = Math.max(maxT, t);

      for (const [name, vec] of stage.vectors) {
        const g = groups.get(name);
        if (!g) continue;
        tmp.copy(g.basePosition).addScaledVector(vec, t);
        g.object.position.copy(tmp);

        // Послойный разлёт деталей модуля — во второй половине этапа
        const subs = subParts.get(name);
        if (subs) {
          const t2 = smootherstep(p, a + (b - a) * 0.35, b);
          for (const s of subs) s.mesh.position.set(s.base.x, s.base.y + s.rank * SUB_SPREAD * t2, s.base.z);
        }
      }

      // Метки-выноски в 3D: следуют за узлом, видимы на активном этапе
      const anchor = anchors.current[i];
      const g = groups.get(stage.anchorGroup);
      if (anchor && g) anchor.position.copy(g.center).add(g.object.position).sub(g.basePosition);
      const el = markers.current[i];
      if (el) {
        const finished = p > stages[stages.length - 1].window[1];
        const active = finished || (p >= a && p < b + 0.02);
        const opacity = active ? '1' : p > b ? '0.35' : '0';
        if (markerState.current[i] !== opacity) {
          markerState.current[i] = opacity;
          el.style.opacity = opacity;
          el.style.transform = `scale(${active ? 1 : 0.8})`;
        }
      }
    });

    // Камера отъезжает по мере разборки, модель медленно поворачивается
    const explode = clamp(p / stages[stages.length - 1].window[1], 0, 1);
    const dist = (compact ? 4.6 : 5.8) + Math.pow(explode, 0.8) * (compact ? 3.2 : 4.4);
    camTarget.set(dist * 0.45, dist * 0.3 + 0.3, dist * 0.84);
    camera.position.x = damp(camera.position.x, camTarget.x, 3, dt);
    camera.position.y = damp(camera.position.y, camTarget.y, 3, dt);
    camera.position.z = damp(camera.position.z, camTarget.z, 3, dt);
    camera.lookAt(0, (compact ? 0.2 : 0.05) - explode * 0.15, 0);

    if (root.current) root.current.rotation.y = damp(root.current.rotation.y, -0.35 + p * 0.9, 4, dt);
  });

  return (
    <group ref={root}>
      <primitive object={scene} />
      {stages.map((stage, i) => (
        <group key={stage.id} ref={(el) => void (anchors.current[i] = el)}>
          <Html center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
            <div
              ref={(el) => void (markers.current[i] = el)}
              className="flex items-center gap-2 opacity-0 transition-[opacity,transform] duration-300"
            >
              <span className="grid size-7 place-items-center rounded-full bg-amber font-mono text-[11px] font-semibold text-black shadow-[0_0_0_4px_rgb(255_154_31/0.25)]">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="label whitespace-nowrap rounded-sm bg-ink px-2 py-1 text-paper max-md:hidden">{stage.title}</span>
            </div>
          </Html>
        </group>
      ))}
    </group>
  );
}
