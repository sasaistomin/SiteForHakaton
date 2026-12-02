'use client';

import type { ComponentProps } from 'react';
import { ExplodedProduct } from './ExplodedProduct';
import { Scene } from './Scene';

// Scene и модель в одном чанке: отдельный next/dynamic внутри Scene создал бы свой Suspense,
// и индикатор загрузки с прогревом шейдеров не дождались бы модели
type Props = Pick<ComponentProps<typeof ExplodedProduct>, 'progress' | 'modelPath'> & { isMobile: boolean };

export function AboutScene({ isMobile, ...product }: Props) {
  return (
    <Scene cameraPosition={[2.1, 2.1, 4.1]} floorY={null} fov={isMobile ? 34 : 30}>
      <ExplodedProduct {...product} compact={isMobile} />
    </Scene>
  );
}
