import { expect, test } from '@playwright/test';

const PAGES = [
  { path: '/', heading: /Шесть люков/, canvas: true },
  { path: '/about', heading: /Игровая коробка/, canvas: true },
  { path: '/buy', heading: /Соберите свой FlipTap/, canvas: true },
  { path: '/play', heading: /Нажмите START/, canvas: true },
  { path: '/opensource', heading: /Берите, печатайте/, canvas: false },
];

for (const { path, heading, canvas } of PAGES) {
  test(`позитивный: ${path} открывается без ошибок, 3D загружается`, async ({ page, baseURL }) => {
    const problems: string[] = [];
    page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
    page.on('pageerror', (e) => problems.push(e.message));
    page.on('request', (r) => {
      if (!r.url().startsWith(baseURL!) && !/^(blob|data):/.test(r.url())) problems.push(`внешний запрос: ${r.url()}`);
    });
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    if (canvas) await expect(page.locator('canvas')).toHaveAttribute('data-ready', 'true');
    else await expect(page.locator('canvas')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    expect(problems).toEqual([]);
  });
}

test('негативный: несуществующая страница и удалённая админка дают 404', async ({ request }) => {
  for (const path of ['/нет-такой', '/admin', '/api/admin/login']) expect((await request.get(path)).status()).toBe(404);
});

test('позитивный: пока модель грузится, виден индикатор', async ({ page }) => {
  let release = () => {};
  const gate = new Promise<void>((r) => (release = r));
  await page.route('**/*.glb*', async (r) => {
    await gate;
    await r.continue();
  });
  await page.goto('/buy');
  await expect(page.getByRole('status', { name: 'Загрузка 3D-модели' })).toContainText('%');
  await expect(page.locator('canvas')).toHaveAttribute('data-ready', 'false');
  release();
  await expect(page.locator('canvas')).toHaveAttribute('data-ready', 'true');
  await expect(page.getByRole('status', { name: 'Загрузка 3D-модели' })).toHaveCount(0);
});

test('негативный: модель не загрузилась, но форма заказа работает', async ({ page }) => {
  await page.route('**/*.glb*', (r) => r.abort());
  await page.goto('/buy');
  await expect(page.getByText('3D-модель не загрузилась')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Соберите свой FlipTap');
  await page.getByRole('button', { name: 'Увеличить' }).click();
  await expect(page.locator('output')).toHaveText('2');
});
