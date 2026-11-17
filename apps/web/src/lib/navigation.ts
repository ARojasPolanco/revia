export const AUTH_PATHS = ['/ingresar', '/registro', '/recuperar', '/verificar-email'] as const;

const AUTH_NEXT_KEY = 'revia_auth_next';
const AUTH_NEXT_TTL_MS = 30 * 60 * 1000;

export function isAuthPath(pathname: string): boolean {
  return AUTH_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export function rememberAuthNext(value: string | null | undefined): void {
  if (typeof window === 'undefined') {
    return;
  }

  const path = safeNextPath(value);

  try {
    if (path === '/') {
      window.localStorage.removeItem(AUTH_NEXT_KEY);
      return;
    }

    window.localStorage.setItem(AUTH_NEXT_KEY, JSON.stringify({ path, at: Date.now() }));
  } catch {
    // El flujo sigue funcionando aunque el navegador bloquee el almacenamiento.
  }
}

export function readAuthNext(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(AUTH_NEXT_KEY);

    if (!raw) {
      return null;
    }

    const saved = JSON.parse(raw) as { path?: unknown; at?: unknown };

    if (
      typeof saved.path !== 'string' ||
      typeof saved.at !== 'number' ||
      Date.now() - saved.at > AUTH_NEXT_TTL_MS
    ) {
      window.localStorage.removeItem(AUTH_NEXT_KEY);
      return null;
    }

    return safeNextPath(saved.path);
  } catch {
    return null;
  }
}

export function clearAuthNext(): void {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.removeItem(AUTH_NEXT_KEY);
  } catch {
    // No bloquea el cierre de sesión ni la navegación.
  }
}

export function safeNextPath(value: string | null | undefined, fallback = '/'): string {
  if (!value) {
    return fallback;
  }

  try {
    const base = typeof window === 'undefined' ? 'http://localhost' : window.location.origin;
    const url = new URL(value, base);

    if (url.origin !== base || isAuthPath(url.pathname)) {
      return fallback;
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
