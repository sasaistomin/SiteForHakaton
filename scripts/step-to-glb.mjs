/**
 * STEP → GLB конвертер для FlipTap.
 *
 * Использование:
 *   npm run convert:model -- [input.step] [output.glb]
 *
 * - Триангулирует STEP через occt-import-js (OpenCascade WASM)
 * - Переводит систему координат Z-up (CAD) → Y-up (glTF)
 * - Центрирует модель и нормирует её до MAX_SIZE единиц
 * - Группирует детали в функциональные узлы (см. GROUPS) — эти узлы
 *   анимируются на странице /about (взрыв-схема)
 * - Сжимает геометрию meshopt'ом (drei/useGLTF декодирует автоматически)
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, weld, join, meshopt, prune, simplify } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const require = createRequire(import.meta.url);
const occtimportjs = require('occt-import-js');

const INPUT = process.argv[2] ?? 'Hatch_Box_v3_assembly_closed.step';
const OUTPUT = process.argv[3] ?? 'public/models/fliptap.glb';
const MAX_SIZE = 2.4;
const SIMPLIFY_ERROR = Number(process.env.SIMPLIFY_ERROR ?? 0.001);

/** Порядок важен: первое совпавшее правило выигрывает. */
const GROUPS = [
  ['wiring', /^Cable_/],
  ['display', /^LCD1602_/],
  ['brain', /^PCB_/],
  ['power', /^(Battery_|Charger_|USB_C|Charge_LEDs|Power_Switch)/],
  ['control', /^(Start_|Buzzer)/],
  ['top', /^(Top_Panel|Panel_Screws)/],
  ['shell', /^(Body|Feet|Front_Screws|Side_Screws)/],
];
const hatchIndex = (name) => name.match(/_(\d)$/)?.[1];

function groupOf(name) {
  for (const [g, re] of GROUPS) if (re.test(name)) return g;
  const i = hatchIndex(name);
  if (i) return `hatch_${i}`;
  return 'misc';
}

/** Материал по имени детали: метал / пластик / печатная плата. */
function pbrFor(name) {
  if (/Screw|Hinge_Axis|Battery_18650|USB|Uno_DC|Headers/.test(name)) return { metallic: 0.85, roughness: 0.3 };
  if (/PCB|Mask/.test(name)) return { metallic: 0.1, roughness: 0.55 };
  if (/LCD1602_Screen/.test(name)) return { metallic: 0.2, roughness: 0.15 };
  if (/LED_RGB|Light_Well/.test(name)) return { metallic: 0.0, roughness: 0.2 };
  return { metallic: 0.05, roughness: 0.6 };
}

console.log(`→ Читаю ${INPUT}`);
const occt = await occtimportjs();
const t0 = Date.now();
const result = occt.ReadStepFile(new Uint8Array(fs.readFileSync(INPUT)), {
  linearUnit: 'millimeter',
  linearDeflectionType: 'bounding_box_ratio',
  linearDeflection: 0.0015,
  angularDeflection: 0.4,
});
if (!result.success) throw new Error('Не удалось прочитать STEP');
console.log(`  триангуляция: ${Date.now() - t0} мс, мешей: ${result.meshes.length}`);

// ---- 1. Собираем детали (листовые узлы сборки) ----
const parts = [];
(function walk(node) {
  if (node.meshes.length) parts.push({ name: node.name, meshes: node.meshes.map((i) => result.meshes[i]) });
  node.children.forEach(walk);
})(result.root);

// ---- 2. Z-up → Y-up и общий bbox ----
const min = [Infinity, Infinity, Infinity];
const max = [-Infinity, -Infinity, -Infinity];
for (const p of parts)
  for (const m of p.meshes) {
    const pos = m.attributes.position.array;
    const nrm = m.attributes.normal?.array;
    const P = new Float32Array(pos.length);
    const N = nrm ? new Float32Array(nrm.length) : null;
    for (let i = 0; i < pos.length; i += 3) {
      // (x, y, z) → (x, z, -y)
      P[i] = pos[i];
      P[i + 1] = pos[i + 2];
      P[i + 2] = -pos[i + 1];
      if (N) {
        N[i] = nrm[i];
        N[i + 1] = nrm[i + 2];
        N[i + 2] = -nrm[i + 1];
      }
      for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], P[i + k]);
        max[k] = Math.max(max[k], P[i + k]);
      }
    }
    m._P = P;
    m._N = N;
  }
const center = min.map((v, k) => (v + max[k]) / 2);
const size = max.map((v, k) => v - min[k]);
const scale = MAX_SIZE / Math.max(...size);
console.log(`  габариты, мм: ${size.map((v) => v.toFixed(1)).join(' × ')}`);

// ---- 3. Строим glTF ----
const doc = new Document();
const buffer = doc.createBuffer();
const scene = doc.createScene('Scene');
const root = doc.createNode('HatchBox');
scene.addChild(root);

const materials = new Map();
function materialFor(name, color) {
  // OpenCascade отдаёт цвета в sRGB, glTF ожидает linear
  const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const c = (color ?? [0.75, 0.75, 0.78]).map(toLinear);
  const pbr = pbrFor(name);
  const key = `${c.map((v) => v.toFixed(3)).join(',')}|${pbr.metallic}|${pbr.roughness}`;
  if (!materials.has(key)) {
    const mat = doc
      .createMaterial(`mat_${materials.size}`)
      .setBaseColorFactor([c[0], c[1], c[2], 1])
      .setMetallicFactor(pbr.metallic)
      .setRoughnessFactor(pbr.roughness);
    if (/LED_RGB|LCD1602_Screen|Charge_LEDs/.test(name)) mat.setEmissiveFactor([c[0] * 0.4, c[1] * 0.4, c[2] * 0.4]);
    materials.set(key, mat);
  }
  return materials.get(key);
}

const groupNodes = new Map();
const groupBoxes = new Map();
for (const part of parts) {
  const g = groupOf(part.name);
  if (!groupNodes.has(g)) {
    const gn = doc.createNode(g);
    root.addChild(gn);
    groupNodes.set(g, gn);
    groupBoxes.set(g, { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
  }
  const box = groupBoxes.get(g);
  const mesh = doc.createMesh(part.name);
  for (const m of part.meshes) {
    const P = m._P;
    for (let i = 0; i < P.length; i += 3)
      for (let k = 0; k < 3; k++) {
        P[i + k] = (P[i + k] - center[k]) * scale;
        box.min[k] = Math.min(box.min[k], P[i + k]);
        box.max[k] = Math.max(box.max[k], P[i + k]);
      }
    const prim = doc
      .createPrimitive()
      .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(P).setBuffer(buffer))
      .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(m.index.array)).setBuffer(buffer))
      .setMaterial(materialFor(part.name, m.color));
    if (m._N) prim.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(m._N).setBuffer(buffer));
    mesh.addPrimitive(prim);
  }
  groupNodes.get(g).addChild(doc.createNode(part.name).setMesh(mesh));
}

// Сохраняем центры групп в extras — пригодится для направления «взрыва»
for (const [g, node] of groupNodes) {
  const b = groupBoxes.get(g);
  node.setExtras({ center: b.min.map((v, k) => +((v + b.max[k]) / 2).toFixed(4)) });
}
console.log(`  групп: ${groupNodes.size} (${[...groupNodes.keys()].join(', ')}), материалов: ${materials.size}`);

// ---- 4. Оптимизация и запись ----
await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);
// join: сливает примитивы одной детали с общим материалом (656 → 157 draw call'ов), имена узлов сохраняются
// simplify: убирает треугольники, пока отклонение формы не превысит SIMPLIFY_ERROR от размера детали
await doc.transform(
  dedup(),
  weld(),
  join({ keepMeshes: true, keepNamed: true }),
  simplify({ simplifier: MeshoptSimplifier, ratio: 0, error: SIMPLIFY_ERROR }),
  prune(),
  meshopt({ encoder: MeshoptEncoder, level: 'high' }),
);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
await io.write(OUTPUT, doc);
console.log(`✓ ${OUTPUT}: ${(fs.statSync(OUTPUT).size / 1024 / 1024).toFixed(2)} МБ`);
