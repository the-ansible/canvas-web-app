/**
 * Runtime configuration derived from Vite build settings.
 *
 * `BASE_PATH` is the URL prefix under which the app is served (e.g. "/apps/canvas/").
 * Use `apiUrl()` and `wsUrl()` to build fetch / WebSocket URLs that respect the base path.
 */

/** Base path from Vite config (e.g. "/apps/canvas/" or "/") — always ends with "/" */
export const BASE_PATH = import.meta.env.BASE_URL;

/** Build an absolute API URL, e.g. apiUrl('/api/canvases') → '/apps/canvas/api/canvases' */
export function apiUrl(path: string): string {
  // Remove leading slash from path to avoid double slash
  const clean = path.startsWith('/') ? path.slice(1) : path;
  return `${BASE_PATH}${clean}`;
}

/** Build a WebSocket URL respecting the current base path */
export function wsUrl(): string {
  if (typeof window === 'undefined') return 'ws://localhost:3001';
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}${BASE_PATH}ws`;
}
