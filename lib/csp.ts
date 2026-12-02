const isDev = process.env.NODE_ENV === 'development';

/**
 * Content-Security-Policy: всё грузится только со своего домена.
 * - 'unsafe-inline' в script-src нужен встроенным скриптам Next.js на статических страницах.
 *   Если на сайте появится пользовательский контент — перейти на nonce через proxy.ts.
 * - 'wasm-unsafe-eval' — декодер meshopt для GLB, blob: — текстуры и воркеры GLTFLoader.
 * - form-action 'none' — все формы отправляются через fetch. При подключении платёжного
 *   шлюза добавить его домен в form-action / connect-src.
 */
export function buildCsp() {
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ''}`,
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data:",
    "font-src 'self'",
    `connect-src 'self' blob: data:${isDev ? ' ws:' : ''}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
  ].join('; ');
}
