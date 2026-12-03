/**
 * Base URL of the backend API – the single source for every request
 * (generated client, token refresh and the remaining fetch calls).
 *
 * - production: VITE_API_BASE='' (same origin, see .env.production)
 * - development: falls back to the local backend on port 3000
 */
export function apiBase(): string {
  const configured = (import.meta as any).env?.VITE_API_BASE
  return configured !== undefined && configured !== null ? String(configured) : 'http://localhost:3000'
}
