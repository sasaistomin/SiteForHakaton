import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Order } from '@/lib/order';

const order = (id: string) =>
  ({ id, name: 'Анна', phone: '0501234567', email: 'a@example.com', city: 'Киев', createdAt: '2026-01-01', edition: 'x', shell: 'x', accent: 'x', qty: 1, total: 1 }) as Order;

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), 'fliptap-'));
  for (const k of ['KV_REST_API_URL', 'KV_REST_API_TOKEN', 'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'VERCEL']) vi.stubEnv(k, undefined);
  vi.stubEnv('ORDERS_DIR', dir);
  vi.resetModules();
  const g = globalThis as Record<string, unknown>;
  delete g.__fliptapQueue;
  delete g.__fliptapHits;
});
afterEach(() => {
  vi.useRealTimers();
  return rm(dir, { recursive: true, force: true });
});
const load = () => import('@/lib/server/store');
const saved = async () => JSON.parse(await readFile(path.join(dir, 'orders.json'), 'utf8'));

describe('ветка «локальный файл»', () => {
  it('20 одновременных заказов не теряются (очередь записи)', async () => {
    const { createOrder } = await load();
    await Promise.all(Array.from({ length: 20 }, (_, i) => createOrder(order(`o${i}`))));
    expect(Object.keys(await saved())).toHaveLength(20);
  });
  it('файл доступен только владельцу', async () => {
    await (await load()).createOrder(order('a'));
    expect((await stat(path.join(dir, 'orders.json'))).mode & 0o777).toBe(0o600);
  });
  it('негативный: испорченный файл не перезаписывается, очередь после ошибки работает', async () => {
    const file = path.join(dir, 'orders.json');
    await writeFile(file, '{битый');
    const { createOrder } = await load();
    await expect(createOrder(order('a'))).rejects.toThrow();
    expect(await readFile(file, 'utf8')).toBe('{битый');
    await writeFile(file, '{}');
    await createOrder(order('b'));
    expect(Object.keys(await saved())).toEqual(['b']);
  });
  it('негативный: на Vercel без Redis заказ отклоняется', async () => {
    vi.stubEnv('VERCEL', '1');
    await expect((await load()).createOrder(order('a'))).rejects.toThrow(/хранилище/i);
  });
});

describe('лимит в памяти', () => {
  it('пропускает ровно limit запросов, ключи независимы, окно истекает', async () => {
    vi.useFakeTimers();
    const { allowRequest } = await load();
    const hit = (key: string) => allowRequest(key, 2, 60);
    expect([await hit('a'), await hit('a'), await hit('a')]).toEqual([true, true, false]);
    expect(await hit('b')).toBe(true);
    vi.advanceTimersByTime(60_000);
    expect(await hit('a')).toBe(true);
  });
});

describe('ветка Redis', () => {
  const mockRedis = (response: Response) => {
    const fetchMock = vi.fn().mockResolvedValue(response);
    vi.stubGlobal('fetch', fetchMock);
    vi.stubEnv('KV_REST_API_URL', 'https://redis.test');
    vi.stubEnv('KV_REST_API_TOKEN', 'token');
    return fetchMock;
  };
  it('сохраняет заказ командой HSET с токеном', async () => {
    const fetchMock = mockRedis(Response.json([{ result: 1 }]));
    await (await load()).createOrder(order('a'));
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://redis.test/multi-exec');
    expect(init.headers.Authorization).toBe('Bearer token');
    expect(JSON.parse(init.body)[0].slice(0, 3)).toEqual(['HSET', 'fliptap:orders', 'a']);
  });
  it.each([
    [5, true],
    [6, false],
  ])('лимит 5: счётчик %i → %s', async (count, expected) => {
    mockRedis(Response.json([{ result: null }, { result: count }]));
    expect(await (await load()).allowRequest('k', 5, 600)).toBe(expected);
  });
  it('негативный: HTTP-ошибка и ошибка команды пробрасываются', async () => {
    mockRedis(new Response('', { status: 500 }));
    await expect((await load()).createOrder(order('a'))).rejects.toThrow('HTTP 500');
    mockRedis(Response.json([{ error: 'OOM' }]));
    await expect((await load()).createOrder(order('a'))).rejects.toThrow('OOM');
  });
});
