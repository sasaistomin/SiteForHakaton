'use client';

import type { ComponentProps } from 'react';
import { PlayProduct } from './PlayProduct';
import { Scene } from './Scene';

// Scene и модель в одном чанке: отдельный next/dynamic внутри Scene создал бы свой Suspense,
// и индикатор загрузки с прогревом шейдеров не дождались бы модели
export function PlayScene(props: ComponentProps<typeof PlayProduct>) {
  return (
    <Scene cameraPosition={[0, 0.7, 6.2]} fov={30} floorY={null}>
      <PlayProduct {...props} />
    </Scene>
  );
}
