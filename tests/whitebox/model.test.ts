// @vitest-environment jsdom
import { cleanup, renderHook } from '@testing-library/react';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useProductModel } from '@/hooks/useProductModel';

const source = vi.hoisted(() => ({ scene: null as unknown }));
vi.mock('@react-three/drei', () => ({ useGLTF: Object.assign(() => source, { preload: vi.fn() }) }));
afterEach(cleanup);

function build() {
  const material = new THREE.MeshStandardMaterial();
  const mesh = (name: string, size: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), material);
    m.name = name;
    return m;
  };
  const shell = new THREE.Group();
  shell.name = 'shell';
  shell.position.set(1, 2, 3);
  shell.add(mesh('Body', 1), mesh('Screw', 0.02));
  const wiring = new THREE.Group();
  wiring.name = 'wiring';
  wiring.add(mesh('Cable_1', 1));
  const scene = new THREE.Group().add(new THREE.Group().add(shell, wiring));
  source.scene = scene;
  return { scene, material };
}
const run = (cloneMaterials?: boolean) => renderHook(() => useProductModel('x.glb', { cloneMaterials })).result.current;

describe('useProductModel', () => {
  it('находит группы, их позиции и центры', () => {
    build();
    const { groups } = run();
    expect([...groups.keys()]).toEqual(['shell', 'wiring']);
    expect(groups.get('shell')!.basePosition.toArray()).toEqual([1, 2, 3]);
    expect(groups.get('shell')!.center.toArray()).toEqual([1, 2, 3]);
  });
  it('тень отбрасывают только крупные видимые детали', () => {
    build();
    const { scene } = run();
    expect(['Body', 'Screw', 'Cable_1'].map((n) => scene.getObjectByName(n)!.castShadow)).toEqual([true, false, false]);
  });
  it('сдвиг клона не портит исходную модель из кэша', () => {
    const { scene } = build();
    run().groups.get('shell')!.object.position.set(9, 9, 9);
    expect(scene.getObjectByName('shell')!.position.x).toBe(1);
  });
  it.each([
    [true, false],
    [false, true],
  ])('cloneMaterials=%s → материал общий: %s', (clone, shared) => {
    const { material } = build();
    const body = run(clone).scene.getObjectByName('Body') as THREE.Mesh;
    expect(body.material === material).toBe(shared);
  });
});
