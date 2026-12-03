/**
 * Authenticated HTTP helpers.
 *
 * A 401 from the API means the access token expired or was revoked
 * (logout elsewhere, password or role change). Both helpers then refresh
 * the access token once and repeat the request. If the refresh fails, the
 * session is ended and the user is sent to the login page.
 */
import axios, { AxiosError, AxiosHeaders, InternalAxiosRequestConfig } from 'axios'
import { getToken } from './token'
import { refreshAccessToken, expireSession } from './tokenRefresh'
import { apiBase } from '../apiBase'

/** Auth endpoints answer 401 for wrong credentials – never refresh for those. */
const AUTH_PATH = /\/api\/v1\/auth\//

function isAuthEndpoint(url: string | undefined): boolean {
  return !!url && AUTH_PATH.test(url)
}

/**
 * Refresh after a 401. Resolves with the new token, or `null` if the request
 * should fail as is. Ends the session when the refresh is rejected.
 */
async function tokenAfterUnauthorized(): Promise<string | null> {
  try {
    const token = await refreshAccessToken()
    if (!token) expireSession()
    return token
  } catch {
    // backend unreachable: keep the session, let the request fail
    return null
  }
}

type RetriableConfig = InternalAxiosRequestConfig & { _authRetried?: boolean }

let interceptorId: number | null = null

/** Installs the 401 handling for all axios requests (incl. the generated client). */
export function installAuthInterceptor() {
  if (interceptorId !== null) return
  interceptorId = axios.interceptors.response.use(undefined, async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined
    if (error.response?.status !== 401 || !config || config._authRetried || isAuthEndpoint(config.url)) {
      throw error
    }

    const token = await tokenAfterUnauthorized()
    if (!token) throw error

    config._authRetried = true
    const headers = AxiosHeaders.from(config.headers)
    headers.set('Authorization', `Bearer ${token}`)
    config.headers = headers
    return axios.request(config)
  })
}

function withAuth(init: RequestInit, token: string | null): RequestInit {
  const headers = new Headers(init.headers)
  if (token) headers.set('Authorization', `Bearer ${token}`)
  else headers.delete('Authorization')
  if (init.body !== undefined && typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  return { ...init, headers, credentials: 'include' }
}

/**
 * `fetch` against the API (path like `/api/v1/...`) with the current access
 * token. On 401 the token is refreshed once and the request repeated.
 */
export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const url = apiBase() + path
  const first = await fetch(url, withAuth(init, getToken()))
  if (first.status !== 401 || isAuthEndpoint(path)) return first

  const token = await tokenAfterUnauthorized()
  if (!token) return first
  return fetch(url, withAuth(init, token))
}

/**
 * `apiFetch` for JSON endpoints: sends `body` as JSON, returns the parsed
 * response (`null` for 204) and throws an `Error` with the backend message
 * for non-2xx responses.
 */
export async function apiJson<T = any>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await apiFetch(path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    let message = text
    try {
      const parsed = JSON.parse(text)
      message = Array.isArray(parsed?.message) ? parsed.message.join(', ') : parsed?.message || text
    } catch {
      // plain text error
    }
    throw new Error(message || `HTTP ${res.status}`)
  }
  if (res.status === 204) return null as T
  const text = await res.text()
  return (text ? JSON.parse(text) : null) as T
}
