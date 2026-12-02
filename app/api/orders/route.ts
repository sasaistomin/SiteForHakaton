import { randomUUID } from 'node:crypto';
import { ACCENTS, EDITIONS, MAX_QTY, SHELLS, parseContact, shippingFor } from '@/lib/order';
import { clientKey, fail, isSameOrigin, readJson, storageError } from '@/lib/server/http';
import { allowRequest, createOrder } from '@/lib/server/store';

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return fail(403, 'Запрос с другого сайта отклонён');
  const body = await readJson(request);
  if (!body) return fail(400, 'Некорректный запрос');
  // Поле-ловушка: людям не видно, боты заполняют. Отвечаем «успехом», но не сохраняем
  if (body.website) return Response.json({ ok: true }, { status: 201 });

  const { contact, errors } = parseContact(body);
  if (Object.keys(errors).length) return fail(400, 'Проверьте поля формы', { errors });

  const edition = EDITIONS.find((e) => e.id === body.edition);
  const shell = SHELLS.find((s) => s.id === body.shell);
  const accent = ACCENTS.find((a) => a.id === body.accent);
  const qty = body.qty;
  if (!edition || !shell || !accent || typeof qty !== 'number' || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) {
    return fail(400, 'Некорректная конфигурация');
  }

  try {
    if (!(await allowRequest(`order:${clientKey(request)}`, 5, 600))) {
      return fail(429, 'Слишком много заказов подряд. Попробуйте через 10 минут.');
    }
    await createOrder({
      ...contact,
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      edition: edition.name,
      shell: shell.name,
      accent: accent.name,
      qty,
      total: edition.price * qty + shippingFor(qty),
    });
  } catch (e) {
    return storageError(e);
  }
  return Response.json({ ok: true }, { status: 201 });
}
