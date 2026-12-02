'use client';

import { useLayoutEffect, type RefObject } from 'react';
import { useThree } from '@react-three/fiber';
import type { Group } from 'three';

/** Если драйвер «завис» на компиляции, всё равно показываем сцену */
const TIMEOUT_MS = 4000;

/**
 * Компилирует шейдеры в фоне, пока холст скрыт, и сообщает, когда можно показывать сцену.
 * (Preload из drei делает то же синхронно и замораживает страницу.)
 */
export function Warmup({ content, onReady }: { content: RefObject<Group | null>; onReady: () => void }) {
  const get = useThree((s) => s.get);

  useLayoutEffect(() => {
    const { gl, scene, camera } = get();
    const group = content.current;
    let cancelled = false;
    const done = () => {
      if (cancelled) return;
      cancelled = true;
      clearTimeout(timer);
      if (group) group.visible = true;
      onReady();
    };
    const timer = setTimeout(done, TIMEOUT_MS);
    gl.compileAsync(scene, camera).then(done, done);
    // Прячем только после вызова: источники света внутри группы должны попасть в шейдеры
    if (group) group.visible = false;
    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (group) group.visible = true;
    };
  }, [get, content, onReady]);

  return null;
}
