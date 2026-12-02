import { afterEach, describe, expect, it, vi } from 'vitest';

async function load(env: string) {
  vi.resetModules();
  vi.stubEnv('NODE_ENV', env);
  return (await import('@/lib/csp')).buildCsp();
}
afterEach(() => vi.unstubAllEnvs());

describe('CSP', () => {
  it('production: разрешён wasm для модели, запрещены eval, фреймы и отправка форм', async () => {
    const csp = await load('production');
    expect(csp).toContain("'wasm-unsafe-eval'");
    expect(csp).not.toContain("'unsafe-eval'");
    for (const rule of ["frame-ancestors 'none'", "form-action 'none'", "object-src 'none'", "base-uri 'none'"]) expect(csp).toContain(rule);
  });
  it('production: нет внешних доменов и масок', async () => {
    expect(await load('production')).not.toMatch(/https?:|\*|ws:/);
  });
  it('development: добавлены eval и ws для hot reload', async () => {
    const csp = await load('development');
    expect(csp).toContain("'unsafe-eval'");
    expect(csp).toContain('ws:');
  });
});
