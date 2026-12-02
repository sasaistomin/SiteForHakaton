'use client';

import type { ComponentProps } from 'react';
import { ConfiguratorProduct } from './ConfiguratorProduct';
import { Scene } from './Scene';

// Scene и модель в одном чанке: отдельный next/dynamic внутри Scene создал бы свой Suspense,
// и индикатор загрузки с прогревом шейдеров не дождались бы модели
export function BuyScene(props: ComponentProps<typeof ConfiguratorProduct>) {
  return (
    <Scene cameraPosition={[0, 1.4, 5.4]} fov={30} floorY={-0.75}>
      <ConfiguratorProduct {...props} />
    </Scene>
  );
}
