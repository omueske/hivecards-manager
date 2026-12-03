/**
 * Access token refresh.
 *
 * - `refreshAccessToken()` exchanges the httpOnly refresh cookie for a new
 *   access token. Concurrent callers share one request (e.g. several API
 *   calls failing with 401 at the same time).
 * - `scheduleRefresh(token)` refreshes proactively 60 s before expiry.
 * - `expireSession()` ends the local session and sends the user to the
 *   login page (with a redirect back to the current page).
 *
 * Call `cancelRefresh()` on logout to stop the timer.
 */

import { setToken, clearToken } from './token'
import { apiBase } from '../apiBase'

// Filled in by the consumer (user store) after it is initialised.
// Using a callback avoids circular imports between this module and the store.
type OnRefreshSuccess = (newToken: string) => void
type OnRefreshFailure = () => void

let _onSuccess: OnRefreshSuccess = () => {}
let _onFailure: OnRefreshFailure = () => {}
let _timerId: ReturnType<typeof setTimeout> | null = null
let _inFlight: Promise<string | null> | null = null

/** Register callbacks.  Called once from the user store setup. */
export function initRefreshCallbacks(onSuccess: OnRefreshSuccess, onFailure: OnRefreshFailure) {
  _onSuccess = onSuccess
  _onFailure = onFailure
}

/** Decode exp from a JWT without any external library. */
function getTokenExp(token: string): number | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    // base64url → base64
    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const json = atob(payload)
    const parsed = JSON.parse(json)
    return typeof parsed.exp === 'number' ? parsed.exp : null
  } catch {
    return null
  }
}

/** Cancel any pending refresh timer. */
export function cancelRefresh() {
  if (_timerId !== null) {
    clearTimeout(_timerId)
    _timerId = null
  }
}

/**
 * Schedule a proactive refresh for the given access token.
 * Will fire 60 s before expiry (minimum 5 s from now).
 */
export function scheduleRefresh(token: string) {
  cancelRefresh()

  const exp = getTokenExp(token)
  if (!exp) return

  const nowMs = Date.now()
  const expiresInMs = exp * 1000 - nowMs
  const refreshInMs = Math.max(expiresInMs - 60_000, 5_000)

  _timerId = setTimeout(async () => {
    _timerId = null
    await doRefresh()
  }, refreshInMs)
}

function clearLocalSession() {
  clearToken()
  localStorage.removeItem('hc_has_refresh')
  cancelRefresh()
}

async function requestNewAccessToken(): Promise<string | null> {
  const resp = await fetch(apiBase() + '/api/v1/auth/refresh', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  })

  // 204 / 401: no (valid) refresh cookie – the session is gone
  const body = resp.ok && resp.status !== 204 ? await resp.json().catch(() => null) : null
  if (!body?.accessToken) {
    clearLocalSession()
    return null
  }

  setToken(body.accessToken)
  _onSuccess(body.accessToken)
  scheduleRefresh(body.accessToken)
  return body.accessToken
}

/**
 * Get a new access token via the refresh cookie.
 * Resolves with the token, or `null` when the session is no longer valid
 * (local session data is cleared then). Rejects on network errors.
 */
export function refreshAccessToken(): Promise<string | null> {
  if (!_inFlight) {
    _inFlight = requestNewAccessToken().finally(() => {
      _inFlight = null
    })
  }
  return _inFlight
}

/**
 * End the local session and go to the login page. After logging in again
 * the user returns to the page they were on.
 */
export function expireSession() {
  clearLocalSession()
  _onFailure()

  const basePath = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '')
  const loginPath = basePath + '/login'
  const { pathname, search, hash } = window.location
  if (pathname.startsWith(loginPath)) return

  const current = (pathname.startsWith(basePath) ? pathname.slice(basePath.length) : pathname) || '/'
  const redirect = current === '/' ? '' : `?redirect=${encodeURIComponent(current + search + hash)}`
  window.location.href = loginPath + redirect
}

/** Timer callback: refresh, log out when the session is gone, retry on network errors. */
export async function doRefresh() {
  try {
    const token = await refreshAccessToken()
    if (!token) expireSession()
  } catch {
    // Network error — try again in 30 s instead of logging out immediately
    _timerId = setTimeout(doRefresh, 30_000)
  }
}
