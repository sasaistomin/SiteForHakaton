import { describe, expect, it, vi } from 'vitest';
import { clientKey, isSameOrigin, readJson, storageError } from '@/lib/server/http';

const req = (headers: Record<string, string>, body?: string) =>
  new Request('http://site.test/api', { method: 'POST', headers, body });
const json = (body: string, type = 'application/json') => readJson(req({ 'content-type': type }, body));

describe('isSameOrigin', () => {
  it('позитивный: свой сайт', () => {
    expect(isSameOrigin(req({ origin: 'https://site.test', host: 'site.test' }))).toBe(true);
  });
  it.each([
    ['чужой сайт', { origin: 'https://evil.test', host: 'site.test' }],
    ['похожий домен', { origin: 'https://site.test.evil.test', host: 'site.test' }],
    ['другой порт', { origin: 'https://site.test:8080', host: 'site.test' }],
    ['нет Origin', { host: 'site.test' }],
    ['Origin: null', { origin: 'null', host: 'site.test' }],
  ])('негативный: %s', (_, headers) => {
    expect(isSameOrigin(req(headers as Record<string, string>))).toBe(false);
  });
});

describe('readJson', () => {
  it('позитивный: объект с кириллицей', async () => {
    expect(await json('{"a":"Привет"}')).toEqual({ a: 'Привет' });
  });
  it('граница: ровно 4096 байт принимается, 4097 нет', async () => {
    const body = (size: number) => `{"a":"${'x'.repeat(size - 8)}"}`;
    expect(await json(body(4096))).not.toBeNull();
    expect(await json(body(4097))).toBeNull();
  });
  it.each(['{', '[]', 'null', '1', '"текст"'])('негативный: %s', async (body) => {
    expect(await json(body)).toBeNull();
  });
  it('негативный: не тот Content-Type и пустое тело', async () => {
    expect(await json('{}', 'text/plain')).toBeNull();
    expect(await readJson(req({ 'content-type': 'application/json' }))).toBeNull();
  });
});

describe('clientKey', () => {
  it('на Vercel берёт IP платформы', () => {
    vi.stubEnv('VERCEL', '1');
    expect(clientKey(req({ 'x-real-ip': '1.2.3.4' }))).toBe('1.2.3.4');
  });
  it('вне Vercel не доверяет заголовку', () => {
    vi.stubEnv('VERCEL', '');
    expect(clientKey(req({ 'x-real-ip': '1.2.3.4' }))).toBe('shared');
  });
});

it('storageError не раскрывает детали клиенту', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  const res = storageError(new Error('token=secret'));
  expect(res.status).toBe(503);
  expect(await res.text()).not.toContain('secret');
  expect(log).toHaveBeenCalledOnce();
});
