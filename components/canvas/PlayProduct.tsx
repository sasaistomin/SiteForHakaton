'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { MODEL_PATH } from '@/lib/content';
import { useProductModel } from '@/hooks/useProductModel';
import { HATCH_COUNT, type HatchState, type ScoreEvent } from '@/hooks/useFlipTapGame';
import { gsap } from '@/lib/gsap';
import { frameStep } from '@/lib/motion';

type Props = {
  flipped: boolean;
  /** Показывать подсказку и подсветку START */
  awaitingStart: boolean;
  /** Идёт раунд — люки кликабельны */
  playing: boolean;
  hatches: HatchState[];
  lastEvent: ScoreEvent | null;
  onStart: () => void;
  onHatchTap: (index: number) => void;
  onSettled?: (flipped: boolean) => void;
  modelPath?: string;
};

const START = /^Start_(Cap|Button)$/;
const HATCH = /^hatch_(\d)$/;
/** Исходная поза: фронтальная грань (дисплей + START) смотрит в камеру */
const FRONT = { x: 0.14, y: 0 };
/** Верхняя панель к зрителю: поворот по X с учётом наклона крышки (~15°) */
const TOP = { x: 1.0, y: Math.PI * 2 };
/** Угол открытия створки, рад (~95°) */
const OPEN_ANGLE = 1.65;

/** Свечение кнопки/LED/колодца по состоянию люка */
const COLORS: Record<HatchState, THREE.Color> = {
  closed: new THREE.Color('#000000'),
  green: new THREE.Color('#19ff6a'),
  red: new THREE.Color('#ff1e1e'),
  hit: new THREE.Color('#b8ffd4'),
  wrong: new THREE.Color('#ff5a3c'),
  miss: new THREE.Color('#ff9a1f'),
};
const LIGHT_POWER: Record<HatchState, number> = { closed: 0, green: 2.6, red: 2.6, hit: 3.6, wrong: 3.6, miss: 1.6 };

const { damp } = THREE.MathUtils;

function findUp(obj: THREE.Object3D | null, re: RegExp) {
  for (let o = obj; o; o = o.parent) {
    const m = o.name.match(re);
    if (m) return m;
  }
  return null;
}

type Hatch = {
  pivot: THREE.Group;
  /** Знак угла, при котором створка поднимается свободным краем вверх */
  dir: number;
  center: THREE.Vector3;
  glowMaterials: THREE.MeshStandardMaterial[];
  color: THREE.Color;
  light: THREE.PointLight;
};

/**
 * Модель на странице «Играть». START на корпусе запускает переворот,
 * затем створки люков открываются на петлях (вращение вокруг Hinge_Axis),
 * а LED, световой колодец и колпачок кнопки подсвечиваются по состоянию люка.
 */
export function PlayProduct({
  flipped,
  awaitingStart,
  playing,
  hatches,
  lastEvent,
  onStart,
  onHatchTap,
  onSettled,
  modelPath = MODEL_PATH,
}: Props) {
  const { scene } = useProductModel(modelPath, { cloneMaterials: true });
  const pivotRef = useRef<THREE.Group>(null);
  const lift = useRef<THREE.Group>(null);
  const [hover, setHover] = useState<'start' | 'hatch' | null>(null);
  const first = useRef(true);
  const hatchesRef = useRef(hatches);
  hatchesRef.current = hatches;

  // ---- Подготовка: материалы START, шарниры створок, подсветка люков ----
  const rig = useMemo(() => {
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3();
    const byName = (name: string) => scene.getObjectByName(name);
    const materialsOf = (node?: THREE.Object3D) => {
      const out: THREE.MeshStandardMaterial[] = [];
      node?.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh) out.push(mesh.material as THREE.MeshStandardMaterial);
      });
      return out;
    };

    const startNode = byName('Start_Cap');
    const startCenter = startNode ? box.setFromObject(startNode).getCenter(new THREE.Vector3()) : new THREE.Vector3(0.4, -0.3, 0.6);

    const list: Hatch[] = [];
    for (let i = 1; i <= HATCH_COUNT; i++) {
      const shutter = byName(`Shutter_${i}`);
      const axis = byName(`Hinge_Axis_${i}`);
      if (!shutter || !axis) continue;
      const hinge = box.setFromObject(axis).getCenter(new THREE.Vector3());
      const shutterCenter = box.setFromObject(shutter).getCenter(new THREE.Vector3());

      // Шарнир: группа в точке оси петли, створка переносится в неё с сохранением положения.
      // (Повторный вызов в StrictMode переиспользует уже созданный шарнир.)
      let pivot = shutter.parent as THREE.Group;
      if (pivot?.name !== `pivot_${i}`) {
        const parent = shutter.parent!;
        pivot = new THREE.Group();
        pivot.name = `pivot_${i}`;
        pivot.position.copy(parent.worldToLocal(hinge.clone()));
        parent.add(pivot);
        pivot.updateMatrixWorld(true);
        pivot.attach(shutter);
      }

      const wellNode = byName(`Light_Well_${i}`);
      const wellCenter = wellNode ? box.setFromObject(wellNode).getCenter(new THREE.Vector3()) : shutterCenter.clone();
      const light = new THREE.PointLight('#ffa63d', 0, 0.9, 1.6);
      light.position.copy(wellCenter).add(new THREE.Vector3(0, 0.12, 0));

      list.push({
        pivot,
        dir: Math.sign(shutterCenter.z - hinge.z) || 1,
        center: shutterCenter,
        glowMaterials: [
          ...materialsOf(byName(`LED_RGB_${i}`)),
          ...materialsOf(wellNode),
          ...materialsOf(byName(`Button_Cap_${i}`)),
        ],
        color: new THREE.Color(0, 0, 0),
        light,
      });
    }
    return { startMaterials: materialsOf(startNode), startCenter, hatches: list };
  }, [scene]);

  // До прогрева шейдеров: число источников света влияет на их код
  useLayoutEffect(() => {
    rig.hatches.forEach((h) => scene.add(h.light));
    return () => rig.hatches.forEach((h) => h.light.removeFromParent());
  }, [rig, scene]);

  const startGlow = useMemo(() => new THREE.Color('#ff8a1f'), []);

  // ---- Переворот модели ----
  useEffect(() => {
    const p = pivotRef.current;
    const l = lift.current;
    if (!p || !l) return;
    if (first.current) {
      first.current = false;
      p.rotation.set(FRONT.x, FRONT.y, 0);
      // START могли нажать до загрузки модели: тогда сразу переворачиваем
      if (!flipped) return;
    }
    const target = flipped ? TOP : FRONT;
    // Перевёрнутая модель выше по кадру — чуть уменьшаем и опускаем, чтобы не наезжала на HUD
    const scale = flipped ? 0.8 : 1;
    const restY = flipped ? -0.2 : 0;
    const tl = gsap.timeline({ onComplete: () => onSettled?.(flipped) });
    tl.to(l.position, { y: 0.45, duration: 0.35, ease: 'power2.out' })
      .to(p.rotation, { x: target.x, y: target.y, duration: 1.15, ease: 'power3.inOut' }, 0.1)
      .to(l.scale, { x: scale, y: scale, z: scale, duration: 1.1, ease: 'power3.inOut' }, 0.1)
      .to(l.position, { y: restY, duration: 0.7, ease: 'back.out(2.2)' }, 0.85);
    return () => void tl.kill();
  }, [flipped, onSettled]);

  // ---- Кадр: створки, свет, подсветка START ----
  useFrame(({ clock }, delta) => {
    const dt = frameStep(delta);

    const pulse = awaitingStart ? (hover === 'start' ? 0.9 : 0.35) + Math.sin(clock.elapsedTime * 3) * 0.25 : 0;
    for (const m of rig.startMaterials) m.emissive.copy(startGlow).multiplyScalar(Math.max(pulse, 0));

    rig.hatches.forEach((h, i) => {
      const s = hatchesRef.current[i] ?? 'closed';
      const open = s === 'green' || s === 'red';
      // Сервопривод: открывается резко, закрывается чуть мягче
      h.pivot.rotation.x = damp(h.pivot.rotation.x, open ? -h.dir * OPEN_ANGLE : 0, open ? 16 : 11, dt);

      const k = 1 - Math.exp(-14 * dt);
      h.color.lerp(COLORS[s], k);
      for (const m of h.glowMaterials) m.emissive.copy(h.color).multiplyScalar(1.6);
      if (s !== 'closed') h.light.color.copy(COLORS[s]);
      h.light.intensity = damp(h.light.intensity, LIGHT_POWER[s], 12, dt);
    });
  });

  useEffect(() => {
    document.body.style.cursor = hover ? 'pointer' : '';
    return () => void (document.body.style.cursor = '');
  }, [hover]);

  const classify = (obj: THREE.Object3D): { kind: 'start' } | { kind: 'hatch'; index: number } | null => {
    if (awaitingStart && findUp(obj, START)) return { kind: 'start' };
    if (playing) {
      const m = findUp(obj, HATCH);
      if (m) return { kind: 'hatch', index: Number(m[1]) - 1 };
    }
    return null;
  };

  const onPointerDown = (e: ThreeEvent<PointerEvent>) => {
    const hit = classify(e.object);
    if (!hit) return;
    e.stopPropagation();
    if (hit.kind === 'start') onStart();
    else onHatchTap(hit.index);
  };

  return (
    <group ref={lift}>
      <group ref={pivotRef}>
        <primitive
          object={scene}
          onPointerDown={onPointerDown}
          // Вне START и раунда наведение не нужно: не тратим время на raycast
          onPointerMove={awaitingStart || playing ? (e: ThreeEvent<PointerEvent>) => setHover(classify(e.object)?.kind ?? null) : undefined}
          onPointerOut={() => setHover(null)}
        />

        <group position={rig.startCenter}>
          <Html center zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
            <div
              className={`flex translate-x-[88px] items-center gap-2 transition-opacity max-md:hidden duration-300 ${awaitingStart ? 'opacity-100' : 'opacity-0'}`}
            >
              <span className="block h-px w-8 bg-amber" />
              <span className="label whitespace-nowrap rounded-full border border-amber/50 bg-paper px-3 py-1.5 text-amber">
                Нажмите START
              </span>
            </div>
          </Html>
        </group>

        {lastEvent && rig.hatches[lastEvent.hatch] && (
          <group position={rig.hatches[lastEvent.hatch].center}>
            <Html center zIndexRange={[11, 0]} style={{ pointerEvents: 'none' }}>
              <span
                key={lastEvent.id}
                className={`score-pop block font-display text-2xl font-bold ${lastEvent.points < 0 ? 'text-[#ff4a3a]' : 'text-[#3dff9a]'}`}
              >
                {lastEvent.points > 0 ? '+' : '−'}
                {Math.abs(lastEvent.points)}
              </span>
            </Html>
          </group>
        )}
      </group>
    </group>
  );
}
