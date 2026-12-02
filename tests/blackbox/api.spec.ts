import { expect, test } from '@playwright/test';

const valid = { name: 'Тест', phone: '0501234567', email: 'test@example.com', city: 'Киев', edition: 'kit', shell: 'bone', accent: 'mint', qty: 1 };

test('позитивный: корректный заказ принят', async ({ request, baseURL }) => {
  const res = await request.post('/api/orders', { data: valid, headers: { origin: baseURL! } });
  expect(res.status()).toBe(201);
});

for (const [name, status, data, origin] of [
  ['чужой сайт', 403, valid, 'https://evil.example'],
  ['пустой заказ', 400, {}, undefined],
  ['количество -1', 400, { ...valid, qty: -1 }, undefined],
  ['неизвестная комплектация', 400, { ...valid, edition: 'free' }, undefined],
  ['слишком большое тело', 400, { ...valid, extra: 'x'.repeat(5000) }, undefined],
] as const) {
  test(`негативный: ${name} → ${status}`, async ({ request, baseURL }) => {
    const res = await request.post('/api/orders', { data, headers: { origin: origin ?? baseURL! } });
    expect(res.status()).toBe(status);
  });
}

test('негативный: чтение заказов через API запрещено', async ({ request }) => {
  expect((await request.get('/api/orders')).status()).toBe(405);
});

test('защитные заголовки и файлы', async ({ request }) => {
  const page = (await request.get('/')).headers();
  expect(page['x-frame-options']).toBe('DENY');
  expect(page['x-content-type-options']).toBe('nosniff');
  expect(page['strict-transport-security']).toBeTruthy();
  expect(page['x-powered-by']).toBeUndefined();
  for (const ext of ['step', 'glb']) {
    const res = await request.head(`/downloads/fliptap-v3.${ext}`);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-disposition']).toBe('attachment');
  }
});
