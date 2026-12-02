import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EXPLODE_STAGES, FEATURES, LINKS, MODEL_PATH } from '@/lib/content';
import { EXPLODE_INTRO, EXPLODE_OUTRO, stageWindow } from '@/lib/explode';
import { MAX_STEP, frameStep } from '@/lib/motion';

const [file, version] = MODEL_PATH.split('?v=');
const glb = readFileSync(`public${file}`);
const gltf = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString('utf8'));
const nodeNames = new Set<string>(gltf.nodes.map((n: { name: string }) => n.name));

describe('модель', () => {
  it('версия в MODEL_PATH совпадает с файлом (иначе браузеры покажут старую из кэша)', () => {
    expect(version).toBe(createHash('sha256').update(glb).digest('hex').slice(0, 8));
  });
  it('это GLB не тяжелее 1 МБ', () => {
    expect(glb.toString('ascii', 0, 4)).toBe('glTF');
    expect(glb.length).toBeLessThan(1024 * 1024);
  });
  it('содержит все узлы взрыв-схемы', () => {
    const groups = EXPLODE_STAGES.flatMap((s) => Object.keys(s.groups));
    expect(groups.filter((g) => !nodeNames.has(g))).toEqual([]);
    expect(new Set(groups).size).toBe(13);
  });
  it('содержит детали, нужные игре и конфигуратору', () => {
    const perHatch = [1, 2, 3, 4, 5, 6].flatMap((i) => ['Shutter', 'Hinge_Axis', 'Light_Well', 'LED_RGB', 'Button_Cap'].map((n) => `${n}_${i}`));
    expect(['Body', 'Top_Panel', 'Start_Cap', ...perHatch].filter((n) => !nodeNames.has(n))).toEqual([]);
  });
});

describe('тексты и ссылки', () => {
  it('id карточек уникальны, ссылка ведёт на репозиторий', () => {
    expect(new Set(FEATURES.map((f) => f.id)).size).toBe(FEATURES.length);
    expect(LINKS.github).toMatch(/^https:\/\/github\.com\/[\w-]+\/[\w-]+$/);
  });
  it('файлы для скачивания на месте', () => {
    expect(['step', 'glb'].every((ext) => existsSync(`public/downloads/fliptap-v3.${ext}`))).toBe(true);
  });
});

describe('stageWindow', () => {
  it('окна идут подряд и заполняют отрезок между вступлением и финалом', () => {
    const windows = EXPLODE_STAGES.map((_, i) => stageWindow(i));
    expect(windows[0][0]).toBeCloseTo(EXPLODE_INTRO);
    expect(windows.at(-1)![1]).toBeCloseTo(1 - EXPLODE_OUTRO);
    windows.slice(1).forEach((w, i) => expect(w[0]).toBeCloseTo(windows[i][1]));
  });
});

describe('frameStep', () => {
  it('обычный кадр не меняет', () => expect(frameStep(1 / 60)).toBe(1 / 60));
  it('долгий фриз ограничивает', () => expect(frameStep(5)).toBe(MAX_STEP));
  it('отрицательный шаг превращает в 0', () => expect(frameStep(-1)).toBe(0));
});
