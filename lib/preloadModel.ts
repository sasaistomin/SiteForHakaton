import { preload } from 'react-dom';
import { MODEL_PATH } from './content';

/**
 * Ставит <link rel="preload"> на модель ещё при SSR: GLB качается параллельно
 * с JS-чанком three.js, а не после него. Параметры совпадают с fetch из
 * THREE.FileLoader (cors + same-origin credentials), поэтому ответ переиспользуется.
 * Файл не импортирует three — безопасно вызывать из UI-слоя.
 */
export function preloadModel(modelPath: string = MODEL_PATH) {
  preload(modelPath, { as: 'fetch', crossOrigin: 'anonymous' });
}
