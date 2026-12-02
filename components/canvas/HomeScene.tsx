'use client';

import type { ComponentProps } from 'react';
import { RotatingProduct } from './RotatingProduct';
import { Scene } from './Scene';

// Scene и модель в одном чанке: отдельный next/dynamic внутри Scene создал бы свой Suspense,
// и индикатор загрузки с прогревом шейдеров не дождались бы модели
type Props = Pick<ComponentProps<typeof RotatingProduct>, 'progress' | 'modelPath'> & { isMobile: boolean };

export function HomeScene({ isMobile, ...product }: Props) {
  return (
    <Scene cameraPosition={[0, 1.5, isMobile ? 6.6 : 7]} floorY={isMobile ? -0.25 : -0.62}>
      <RotatingProduct {...product} offsetY={isMobile ? 0.38 : 0.12} />
    </Scene>
  );
}
