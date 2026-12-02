import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Order } from '@/lib/order';

/**
 * Хранилище заказов и счётчиков запросов.
 * - Есть переменные Upstash Redis (Vercel → Storage) — данные там.
 * - Нет — локальный файл .data/orders.json (папку меняет ORDERS_DIR, её используют тесты). На Vercel диск временный, поэтому там без Redis
 *   заказ отклоняется с ошибкой, а не теряется молча.
 */
const REDIS_URL = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const useRedis = Boolean(REDIS_URL && REDIS_TOKEN);
const KEY = 'fliptap:orders';
const FILE = path.join(process.env.ORDERS_DIR ?? path.join(process.cwd(), '.data'), 'orders.json');

type Command = (string | number)[];

async function redis(commands: Command[]): Promise<unknown[]> {
  const res = await fetch(`${REDIS_URL}/multi-exec`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands),
    cache: 'no-store',
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`Redis: HTTP ${res.status}`);
  const results = (await res.json()) as { result?: unknown; error?: string }[];
  return results.map((r) => {
    if (r.error) throw new Error(`Redis: ${r.error}`);
    return r.result;
  });
}

// globalThis — чтобы очередь и счётчики были общими для всех маршрутов
const shared = globalThis as typeof globalThis & {
  __fliptapQueue?: Promise<unknown>;
  __fliptapHits?: Map<string, { count: number; resetAt: number }>;
};

async function readLocal(): Promise<Record<string, Order>> {
  if (process.env.VERCEL) throw new Error('Не подключено хранилище: добавьте Upstash Redis в проект Vercel');
  try {
    return JSON.parse(await readFile(FILE, 'utf8'));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return {};
    throw e;
  }
}

/** Изменения файла идут строго по очереди, запись атомарная */
function updateLocal<T>(change: (orders: Record<string, Order>) => T): Promise<T> {
  const run = async () => {
    const orders = await readLocal();
    const result = change(orders);
    await mkdir(path.dirname(FILE), { recursive: true, mode: 0o700 });
    await writeFile(`${FILE}.tmp`, JSON.stringify(orders, null, 2), { mode: 0o600 });
    await rename(`${FILE}.tmp`, FILE);
    return result;
  };
  const next = (shared.__fliptapQueue ?? Promise.resolve()).then(run, run);
  shared.__fliptapQueue = next.catch(() => undefined);
  return next;
}

export async function createOrder(order: Order) {
  if (useRedis) await redis([['HSET', KEY, order.id, JSON.stringify(order)]]);
  else await updateLocal((orders) => void (orders[order.id] = order));
}

/** true — запрос укладывается в лимит */
export async function allowRequest(key: string, limit: number, windowSec: number): Promise<boolean> {
  if (useRedis) {
    const k = `fliptap:rate:${key}`;
    const [, count] = await redis([['SET', k, 0, 'EX', windowSec, 'NX'], ['INCR', k]]);
    return Number(count) <= limit;
  }
  const hits = (shared.__fliptapHits ??= new Map());
  const now = Date.now();
  for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  const entry = hits.get(key) ?? { count: 0, resetAt: now + windowSec * 1000 };
  entry.count += 1;
  hits.set(key, entry);
  return entry.count <= limit;
}
