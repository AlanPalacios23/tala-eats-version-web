import { describe, expect, it } from 'vitest';
import { localApiProxy } from '../dev-api-proxy';

describe('isolated PWA development proxy', () => {
  it('does not route API traffic when no target was set', () => {
    expect(localApiProxy()).toBeUndefined();
    expect(localApiProxy('')).toBeUndefined();
  });

  it('routes /api/v1 only to the explicitly selected loopback port', () => {
    expect(localApiProxy('http://127.0.0.1:18193/')).toEqual({
      '/api/v1': { target: 'http://127.0.0.1:18193', changeOrigin: true },
    });
  });

  it.each([
    'https://talaeats.alan-palacios-dev.com', 'http://127.0.0.1.evil.test:80',
    'http://127.0.0.1:18193/api/v1', 'http://127.0.0.1:18193?env=live',
    'http://127.0.0.1:18193#test', 'http://127.0.0.1:0',
    'http://127.0.0.1:65536', 'http://user@127.0.0.1:18193',
    '//127.0.0.1:18193', 'http://127.0.0.1:18193\n',
  ])('rejects a non-canonical or unsafe origin: %s', (origin) => {
    expect(() => localApiProxy(origin)).toThrow('must be http://127.0.0.1:PORT');
  });
});
