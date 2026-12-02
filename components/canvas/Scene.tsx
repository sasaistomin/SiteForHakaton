'use client';

import { Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { Loader } from './Loader';
import { AdaptiveCamera } from './AdaptiveCamera';
import { FloorShadow } from './FloorShadow';
import { SceneBoundary } from './SceneBoundary';
import { Warmup } from './Warmup';

type Props = {
  children: ReactNode;
  cameraPosition?: [number, number, number];
  fov?: number;
  /** Y-координата «пола» для мягкой контактной тени; null — без тени */
  floorY?: number | null;
  className?: string;
  /** Отключить тени (например, на слабых устройствах) */
  shadows?: boolean;
};

/**
 * Базовая 3D-сцена: HDR-окружение (студийные лайтформеры рендерятся в float-cubemap
 * прямо в браузере — без внешних .hdr-запросов), мягкие тени, ambient + key/rim свет,
 * адаптивный FOV и динамическое снижение DPR при просадке FPS.
 * Рендер ставится на паузу, когда холст уходит за пределы экрана.
 */
export function Scene({
  children,
  cameraPosition = [0, 1.2, 5.2],
  fov = 30,
  floorY = -0.62,
  className,
  shadows = true,
}: Props) {
  // DPR не выше реального у экрана (иначе на 1x-мониторах рисуем в 2–4 раза больше пикселей) и не выше 2
  const [maxDpr] = useState(() => (typeof window === 'undefined' ? 1 : Math.min(window.devicePixelRatio || 1, 2)));
  const [dpr, setDpr] = useState(() => Math.min(maxDpr, 1.5));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(true);
  // Шейдеры готовы — холст плавно проявляется
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const content = useRef<THREE.Group>(null);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    el.style.transition = 'opacity 0.6s ease-out';
    el.style.opacity = ready ? '1' : '0';
    el.dataset.ready = String(ready);
  }, [ready]);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: '100px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <SceneBoundary>
      <Canvas
        ref={canvasRef}
        className={className}
        frameloop={visible ? 'always' : 'never'}
        shadows={shadows ? 'percentage' : false}
        dpr={dpr}
        camera={{ position: cameraPosition, fov, near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onCreated={({ gl, camera }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping;
          gl.toneMappingExposure = 1.05;
          camera.lookAt(0, 0, 0);
        }}
      >
        {/* FPS меряем только после прогрева, иначе качество снизится из-за загрузки */}
        {ready && <PerformanceMonitor onIncline={() => setDpr(maxDpr)} onDecline={() => setDpr(1)} flipflops={3} />}
        <AdaptiveCamera fov={fov} />

        <ambientLight intensity={0.45} />
        <directionalLight
          position={[3.5, 6, 3]}
          intensity={1.6}
          castShadow={shadows}
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
          shadow-radius={6}
          shadow-camera-left={-3}
          shadow-camera-right={3}
          shadow-camera-top={3}
          shadow-camera-bottom={-3}
        />
        <directionalLight position={[-4, 2, -3]} intensity={0.9} color="#ffd9b0" />
        {/* Тёплый контровой свет сзади — подсвечивает силуэт на фоне свечения */}
        <directionalLight position={[0, 1.2, -5]} intensity={1.3} color="#ff9a3c" />
        <pointLight position={[2.5, 0.3, -2.5]} intensity={4} distance={8} color="#ff7a1f" />

        <Environment resolution={256} frames={1} environmentIntensity={0.9}>
          <Lightformer form="rect" intensity={3} position={[0, 4, 1]} rotation-x={Math.PI / 2} scale={[8, 4, 1]} />
          <Lightformer form="rect" intensity={1.6} position={[-5, 1, 1]} rotation-y={Math.PI / 2} scale={[6, 2, 1]} />
          <Lightformer form="rect" intensity={1.2} position={[5, 1.5, -1]} rotation-y={-Math.PI / 2} scale={[6, 2, 1]} color="#ffe2c0" />
          <Lightformer form="ring" intensity={1.5} position={[0, 1, -5]} scale={3} color="#ff9a1f" />
        </Environment>

        <Suspense fallback={null}>
          <group ref={content}>{children}</group>
          <Warmup content={content} onReady={onReady} />
        </Suspense>

        {floorY !== null && <FloorShadow y={floorY} />}
      </Canvas>
      {!ready && <Loader />}
    </SceneBoundary>
  );
}
