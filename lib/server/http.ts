export const fail = (status: number, error: string, extra: object = {}) => Response.json({ error, ...extra }, { status });

/** Защита от CSRF: изменяющие запросы принимаются только со своего сайта */
export function isSameOrigin(request: Request) {
  const origin = request.headers.get('origin');
  try {
    return !!origin && new URL(origin).host === request.headers.get('host');
  } catch {
    return false;
  }
}

/** IP берём только на Vercel: там заголовок ставит платформа, в других местах его легко подделать */
export const clientKey = (request: Request) =>
  (process.env.VERCEL && request.headers.get('x-real-ip')) || 'shared';

/** JSON-объект не больше 4 КБ, иначе null */
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  if (!request.headers.get('content-type')?.startsWith('application/json') || !request.body) return null;
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
      size += chunk.byteLength;
      if (size > 4096) return null;
      chunks.push(chunk);
    }
    const data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    return data && typeof data === 'object' && !Array.isArray(data) ? data : null;
  } catch {
    return null;
  }
}

export function storageError(e: unknown) {
  console.error('[storage]', e instanceof Error ? e.message : e);
  return fail(503, 'Хранилище временно недоступно. Попробуйте позже.');
}
