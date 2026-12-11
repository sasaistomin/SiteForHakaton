import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/orders/route';
import { allowRequest, createOrder } from '@/lib/server/store';

vi.mock('@/lib/server/store', () => ({ allowRequest: vi.fn(), createOrder: vi.fn() }));

const valid = { name: 'Анна', phone: '0501234567', email: 'a@example.com', city: 'Киев', edition: 'kit', shell: 'bone', accent: 'mint', qty: 2 };
const send = (body: unknown, origin = 'http://site.test') =>
  POST(new Request('http://site.test/api/orders', { method: 'POST', headers: { origin, host: 'site.test', 'content-type': 'application/json' }, body: JSON.stringify(body) }));

beforeEach(() => {
  vi.mocked(allowRequest).mockReset().mockResolvedValue(true);
  vi.mocked(createOrder).mockReset().mockResolvedValue(undefined);
});

describe('POST /api/orders: позитивные', () => {
  it('сохраняет заказ, цену считает сам и игнорирует присланную', async () => {
    expect((await send({ ...valid, total: 1, price: 1, id: 'hack' })).status).toBe(201);
    const saved = vi.mocked(createOrder).mock.calls[0][0];
    expect(saved).toMatchObject({ edition: 'DIY-кит', shell: 'Кістка', accent: 'М’ята', qty: 2, total: 16800 });
    expect(saved.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(saved).not.toHaveProperty('price');
  });
  it('за 1 шт. добавляет доставку', async () => {
    await send({ ...valid, qty: 1 });
    expect(vi.mocked(createOrder).mock.calls[0][0].total).toBe(8990);
  });
});

describe('POST /api/orders: негативные', () => {
  it.each([
    ['чужой Origin', 403, valid, 'http://evil.test'],
    ['не объект', 400, [], undefined],
    ['плохой email', 400, { ...valid, email: 'x' }, undefined],
    ['нет такой комплектации', 400, { ...valid, edition: '__proto__' }, undefined],
    ['нет такого корпуса', 400, { ...valid, shell: 'x' }, undefined],
    ['нет такого цвета кнопок', 400, { ...valid, accent: null }, undefined],
    ['количество 0', 400, { ...valid, qty: 0 }, undefined],
    ['количество 11', 400, { ...valid, qty: 11 }, undefined],
    ['дробное количество', 400, { ...valid, qty: 1.5 }, undefined],
    ['количество строкой', 400, { ...valid, qty: '2' }, undefined],
  ])('%s → %i, ничего не сохраняется', async (_, status, body, origin) => {
    expect((await send(body, origin)).status).toBe(status);
    expect(createOrder).not.toHaveBeenCalled();
  });
  it('ловушка для ботов: 201 без сохранения', async () => {
    expect((await send({ ...valid, website: 'spam' })).status).toBe(201);
    expect(createOrder).not.toHaveBeenCalled();
  });
  it('превышен лимит → 429', async () => {
    vi.mocked(allowRequest).mockResolvedValue(false);
    expect((await send(valid)).status).toBe(429);
    expect(createOrder).not.toHaveBeenCalled();
  });
  it('хранилище упало → 503', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(createOrder).mockRejectedValue(new Error('down'));
    expect((await send(valid)).status).toBe(503);
  });
});
