import { expect, test } from '@playwright/test';

test('навигация через меню по всем страницам', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('banner').getByRole('navigation');
  for (const [name, url] of [['Що це?', '/about'], ['Купити', '/buy'], ['Грати', '/play'], ['Open Source', '/opensource'], ['Головна', '/']]) {
    await nav.getByRole('link', { name }).click();
    await expect(page).toHaveURL(url);
    await expect(nav.locator('[aria-current="page"]')).toHaveText(name);
  }
});

test('главная: скролл показывает карточки по очереди', async ({ page }) => {
  await page.goto('/');
  const first = page.getByRole('heading', { name: 'Шість люків на сервоприводах' });
  await expect(first).toBeHidden();
  const at = (part: number) => page.evaluate((p) => window.scrollTo(0, window.innerHeight * 6 * p), part);
  await at(0.15);
  await expect(first).toBeVisible();
  await at(0.98);
  await expect(page.getByRole('heading', { name: 'Відкрито до останнього гвинта' })).toBeVisible();
  await expect(first).toBeHidden();
});

test('взрыв-схема: в конце показан итог разборки', async ({ page }) => {
  await page.goto('/about');
  await page.evaluate(() => window.scrollTo(0, window.innerHeight * 7.95));
  await expect(page.getByText('Повне розбирання')).toBeVisible();
});

test('заказ: позитивный сценарий', async ({ page }) => {
  await page.goto('/buy');
  await page.getByRole('button', { name: /DIY-кит/ }).click();
  await page.getByRole('button', { name: 'Олива' }).click();
  await page.getByLabel('Ім’я').fill('Тест');
  await page.getByLabel('Телефон').fill('0501234567');
  await page.getByLabel('Email').fill('test@example.com');
  await page.getByLabel('Місто').fill('Киев');
  await page.getByRole('button', { name: /Оформити передзамовлення/ }).click();
  await expect(page.getByText('Замовлення оформлено')).toBeVisible();
  await expect(page.getByText(/1 × DIY-кит, Олива/)).toBeVisible();
});

test('заказ: негативный, неверные поля подсвечены и запрос не уходит', async ({ page }) => {
  let sent = false;
  page.on('request', (r) => (sent ||= r.url().endsWith('/api/orders')));
  await page.goto('/buy');
  await page.getByLabel('Email').fill('не-почта');
  await page.getByRole('button', { name: /Оформити передзамовлення/ }).click();
  await expect(page.getByText('Потрібен коректний email')).toBeVisible();
  await expect(page.getByText('Вкажіть ім’я')).toBeVisible();
  expect(sent).toBe(false);
});

test('заказ: негативный, без JS данные не попадают в адрес', async ({ browser, baseURL }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false, baseURL })).newPage();
  await page.goto('/buy');
  await expect(page.locator('form')).toHaveAttribute('method', 'post');
  expect((await page.goto('/buy'))!.headers()['content-security-policy']).toContain("form-action 'none'");
  await page.context().close();
});

test('игра: полный раунд с клавиатуры', async ({ page }) => {
  await page.goto('/play');
  await expect(page.locator('canvas')).toHaveAttribute('data-ready', 'true');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Рахунок')).toBeVisible();
  const result = page.getByRole('dialog', { name: 'Результат' });
  // Жмём всё подряд: попадания и ошибки неизбежны
  for (let i = 0; !(await result.isVisible()) && i < 1500; i++) {
    await page.keyboard.press(String((i % 6) + 1));
    await page.waitForTimeout(30);
  }
  await expect(result).toBeVisible();
  const [hits, wrong] = (await result.locator('dd').allTextContents()).map(Number);
  expect(hits + wrong).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Перевернути назад' }).click();
  await expect(page.getByRole('heading', { name: /Натисніть START/ })).toBeVisible();
});

test('игра: START нажат до загрузки модели, раунд всё равно начинается', async ({ page }) => {
  let release = () => {};
  const gate = new Promise<void>((r) => (release = r));
  await page.route('**/*.glb*', async (r) => {
    await gate;
    await r.continue();
  });
  await page.goto('/play');
  await expect(page.getByRole('status', { name: 'Завантаження 3D-моделі' })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Відкриваємо поле…' })).toBeVisible();
  release();
  await expect(page.getByText('Рахунок')).toBeVisible();
});
