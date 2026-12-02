import { expect, test } from '@playwright/test';

// Имя файла важно: идёт последним, потому что исчерпывает общий лимит заказов
test('негативный: поток заказов упирается в лимит 429', async ({ request, baseURL }) => {
  const data = { name: 'Тест', phone: '0501234567', email: 'test@example.com', city: 'Киев', edition: 'kit', shell: 'bone', accent: 'mint', qty: 1 };
  const codes: number[] = [];
  for (let i = 0; i < 6; i++) codes.push((await request.post('/api/orders', { data, headers: { origin: baseURL! } })).status());
  expect(codes.at(-1)).toBe(429);
});
