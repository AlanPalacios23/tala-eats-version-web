// No production fallback. QA may forward a staging API to a local port.
export function localApiProxy(origin?: string) {
  if (!origin) return undefined;
  const match = /^http:\/\/127\.0\.0\.1:([1-9][0-9]{0,4})\/?$/.exec(origin);
  if (!match || match[0] !== origin || Number(match[1]) > 65535) {
    throw new Error('TALA_EATS_DEV_API_ORIGIN must be http://127.0.0.1:PORT');
  }
  return {
    '/api/v1': { target: `http://127.0.0.1:${match[1]}`, changeOrigin: true },
  };
}
