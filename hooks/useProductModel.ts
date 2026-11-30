'use client';

import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { MODEL_PATH } from '@/lib/content';

export type ModelPart = {
  /** Узел-группа из GLB (shell, top, hatch_1 …) */
  object: THREE.Object3D;
  /** Исходная позиция — от неё считаются смещения при разборке */
  basePosition: THREE.Vector3;
  /** Центр bbox в координатах модели */
  center: THREE.Vector3;
};

/**
 * Загружает модель продукта и возвращает независимый клон сцены
 * (чтобы анимации одной страницы не «протекали» на другую) + словарь групп.
 *
 * @param modelPath путь к .glb/.gltf — подмените, чтобы показать другую модель
 * @param options.cloneMaterials клонировать материалы (нужно, если их будут перекрашивать)
 */
export function useProductModel(modelPath: string = MODEL_PATH, options: { cloneMaterials?: boolean } = {}) {
  const { scene } = useGLTF(modelPath);
  const { cloneMaterials = false } = options;

  return useMemo(() => {
    const root = scene.clone(true);
    const groups = new Map<string, ModelPart>();
    const box = new THREE.Box3();

    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        if (cloneMaterials) {
          mesh.material = Array.isArray(mesh.material)
            ? mesh.material.map((m) => m.clone())
            : mesh.material.clone();
        }
      }
    });

    // Группы — потомки первого узла, у которого больше одного ребёнка
    // (для FlipTap это корень «HatchBox»; для любой другой модели — её верхний уровень).
    let container: THREE.Object3D = root;
    while (container.children.length === 1) container = container.children[0];
    container.children.forEach((child) => {
      box.setFromObject(child);
      groups.set(child.name, {
        object: child,
        basePosition: child.position.clone(),
        center: box.getCenter(new THREE.Vector3()),
      });
    });

    return { scene: root, groups };
  }, [scene, cloneMaterials]);
}

useProductModel.preload = (modelPath: string = MODEL_PATH) => useGLTF.preload(modelPath);
