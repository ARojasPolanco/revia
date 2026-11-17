import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearAuthNext,
  isAuthPath,
  readAuthNext,
  rememberAuthNext,
  safeNextPath,
} from '../navigation';

describe('navigation', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('acepta rutas internas y conserva query y hash', () => {
    expect(safeNextPath('/compras?estado=pending#detalle')).toBe('/compras?estado=pending#detalle');
  });

  it('rechaza destinos externos', () => {
    expect(safeNextPath('https://example.com')).toBe('/');
    expect(safeNextPath('//example.com')).toBe('/');
  });

  it('rechaza volver a rutas de autenticación', () => {
    expect(safeNextPath('/ingresar?next=/compras')).toBe('/');
    expect(safeNextPath('/registro')).toBe('/');
  });

  it('reconoce rutas de autenticación', () => {
    expect(isAuthPath('/ingresar')).toBe(true);
    expect(isAuthPath('/ingresar/google')).toBe(true);
    expect(isAuthPath('/ingresarx')).toBe(false);
  });

  it('conserva el destino post-login en el navegador', () => {
    rememberAuthNext('/publicaciones/listing-1?buy=1');

    expect(readAuthNext()).toBe('/publicaciones/listing-1?buy=1');

    clearAuthNext();
    expect(readAuthNext()).toBeNull();
  });

  it('no guarda destinos externos', () => {
    rememberAuthNext('https://example.com');

    expect(readAuthNext()).toBeNull();
  });
});
