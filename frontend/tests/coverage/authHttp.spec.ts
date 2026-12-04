import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import axios, { AxiosAdapter, AxiosError } from 'axios'
import { apiFetch, apiJson, installAuthInterceptor } from '../../src/auth/http'
import { refreshAccessToken, expireSession, initRefreshCallbacks, cancelRefresh } from '../../src/auth/tokenRefresh'
import { getToken, setToken } from '../../src/auth/token'

const REFRESH = '/api/v1/auth/refresh'

function jsonResponse(status: number, body?: unknown) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/** fetch mock: refresh answers with `refresh`, everything else via `api` */
function mockFetch(api: (url: string, init: RequestInit) => Response, refresh: () => Response | Promise<Response>) {
  const fn = vi.fn(async (url: string, init: RequestInit = {}) =>
    String(url).endsWith(REFRESH) ? refresh() : api(String(url), init),
  )
  ;(globalThis as any).fetch = fn
  return fn
}

const authHeader = (init: RequestInit | undefined) => new Headers(init?.headers).get('Authorization')

let originalLocation: Location
let onSuccess: ReturnType<typeof vi.fn>
let onFailure: ReturnType<typeof vi.fn>

function setLocation(pathname: string, search = '') {
  delete (window as any).location
  ;(window as any).location = { pathname, search, hash: '', href: pathname + search }
}

beforeEach(() => {
  localStorage.clear()
  originalLocation = window.location
  setLocation('/hives', '?apiary=1')
  onSuccess = vi.fn()
  onFailure = vi.fn()
  initRefreshCallbacks(onSuccess, onFailure)
})

afterEach(() => {
  cancelRefresh()
  ;(window as any).location = originalLocation
  vi.restoreAllMocks()
})

describe('refreshAccessToken', () => {
  it('shares one refresh request between concurrent callers', async () => {
    let release!: (r: Response) => void
    const fetchMock = mockFetch(
      () => jsonResponse(200),
      () => new Promise<Response>((r) => (release = r)),
    )

    const a = refreshAccessToken()
    const b = refreshAccessToken()
    release(jsonResponse(200, { accessToken: 'fresh' }))

    await expect(Promise.all([a, b])).resolves.toEqual(['fresh', 'fresh'])
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(getToken()).toBe('fresh')
    expect(onSuccess).toHaveBeenCalledWith('fresh')
  })

  it('returns null and clears the local session when the refresh is rejected', async () => {
    setToken('old')
    localStorage.setItem('hc_has_refresh', '1')
    mockFetch(() => jsonResponse(200), () => jsonResponse(401))

    await expect(refreshAccessToken()).resolves.toBeNull()
    expect(getToken()).toBeNull()
    expect(localStorage.getItem('hc_has_refresh')).toBeNull()
  })
})

describe('expireSession', () => {
  it('redirects to the login page with the current page as redirect', () => {
    setToken('old')
    expireSession()
    expect(onFailure).toHaveBeenCalled()
    expect(getToken()).toBeNull()
    expect(window.location.href).toBe('/login?redirect=' + encodeURIComponent('/hives?apiary=1'))
  })

  it('does not redirect when already on the login page', () => {
    setLocation('/login')
    expireSession()
    expect(window.location.href).toBe('/login')
  })
})

describe('apiFetch', () => {
  it('sends the access token', async () => {
    setToken('tok')
    const fetchMock = mockFetch(() => jsonResponse(200, { ok: 1 }), () => jsonResponse(401))
    const res = await apiFetch('/api/v1/hives')
    expect(res.status).toBe(200)
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/v1\/hives$/)
    expect(authHeader(fetchMock.mock.calls[0][1])).toBe('Bearer tok')
    expect(fetchMock.mock.calls[0][1].credentials).toBe('include')
  })

  it('refreshes once on 401 and repeats the request with the new token', async () => {
    setToken('expired')
    const fetchMock = mockFetch(
      (_url, init) => (authHeader(init) === 'Bearer fresh' ? jsonResponse(200, { ok: 1 }) : jsonResponse(401)),
      () => jsonResponse(200, { accessToken: 'fresh' }),
    )

    const res = await apiFetch('/api/v1/hives', { method: 'POST', body: JSON.stringify({ a: 1 }) })

    expect(res.status).toBe(200)
    expect(fetchMock).toHaveBeenCalledTimes(3) // request, refresh, retry
    const retryInit = fetchMock.mock.calls[2][1]
    expect(retryInit.method).toBe('POST')
    expect(retryInit.body).toBe(JSON.stringify({ a: 1 }))
    expect(new Headers(retryInit.headers).get('Content-Type')).toBe('application/json')
  })

  it('ends the session when the refresh fails', async () => {
    setToken('expired')
    mockFetch(() => jsonResponse(401), () => jsonResponse(401))

    const res = await apiFetch('/api/v1/hives')

    expect(res.status).toBe(401)
    expect(getToken()).toBeNull()
    expect(window.location.href).toContain('/login?redirect=')
  })

  it('keeps the session when the backend is unreachable during refresh', async () => {
    setToken('expired')
    mockFetch(
      () => jsonResponse(401),
      () => Promise.reject(new TypeError('Failed to fetch')),
    )

    const res = await apiFetch('/api/v1/hives')

    expect(res.status).toBe(401)
    expect(getToken()).toBe('expired')
    expect(window.location.href).toBe('/hives?apiary=1')
  })

  it('never refreshes for auth endpoints (e.g. wrong password)', async () => {
    const fetchMock = mockFetch(() => jsonResponse(401, { message: 'Invalid credentials' }), () => jsonResponse(200, { accessToken: 'x' }))
    const res = await apiFetch('/api/v1/auth/login', { method: 'POST', body: '{}' })
    expect(res.status).toBe(401)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})

describe('apiJson', () => {
  it('parses JSON and returns null for 204', async () => {
    mockFetch((url) => (url.endsWith('/empty') ? new Response(null, { status: 204 }) : jsonResponse(200, { a: 1 })), () => jsonResponse(401))
    await expect(apiJson('/api/v1/x')).resolves.toEqual({ a: 1 })
    await expect(apiJson('/api/v1/empty', 'DELETE')).resolves.toBeNull()
  })

  it('throws the backend message for errors', async () => {
    mockFetch(() => jsonResponse(400, { message: ['name must not be empty', 'x is invalid'] }), () => jsonResponse(401))
    await expect(apiJson('/api/v1/x', 'POST', {})).rejects.toThrow('name must not be empty, x is invalid')
  })
})

describe('axios interceptor', () => {
  installAuthInterceptor()

  /** adapter: 401 unless the request carries `Bearer <validToken>` */
  function adapter(validToken: string) {
    const calls: string[] = []
    const fn: AxiosAdapter = async (config) => {
      const auth = String(config.headers?.get?.('Authorization') ?? config.headers?.Authorization ?? '')
      calls.push(auth)
      if (auth === `Bearer ${validToken}`) {
        return { data: { ok: 1 }, status: 200, statusText: 'OK', headers: {}, config }
      }
      const response = { data: {}, status: 401, statusText: 'Unauthorized', headers: {}, config }
      throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, null, response as any)
    }
    return { fn, calls }
  }

  it('refreshes on 401 and retries the request with the new token', async () => {
    mockFetch(() => jsonResponse(200), () => jsonResponse(200, { accessToken: 'fresh' }))
    const { fn, calls } = adapter('fresh')

    const res = await axios.request({ url: 'http://localhost:3000/api/v1/hives', adapter: fn, headers: { Authorization: 'Bearer expired' } })

    expect(res.status).toBe(200)
    expect(calls).toEqual(['Bearer expired', 'Bearer fresh'])
  })

  it('does not loop: a second 401 after the retry is returned as error', async () => {
    mockFetch(() => jsonResponse(200), () => jsonResponse(200, { accessToken: 'still-bad' }))
    const { fn, calls } = adapter('never')

    await expect(axios.request({ url: 'http://localhost:3000/api/v1/hives', adapter: fn })).rejects.toMatchObject({
      response: { status: 401 },
    })
    expect(calls).toHaveLength(2)
  })

  it('ends the session when the refresh is rejected', async () => {
    setToken('expired')
    mockFetch(() => jsonResponse(200), () => jsonResponse(401))
    const { fn } = adapter('fresh')

    await expect(axios.request({ url: 'http://localhost:3000/api/v1/hives', adapter: fn })).rejects.toBeTruthy()
    expect(getToken()).toBeNull()
    expect(window.location.href).toContain('/login?redirect=')
  })

  it('ignores 401 from auth endpoints', async () => {
    const fetchMock = mockFetch(() => jsonResponse(200), () => jsonResponse(200, { accessToken: 'x' }))
    const { fn, calls } = adapter('never')

    await expect(axios.request({ url: 'http://localhost:3000/api/v1/auth/login', adapter: fn })).rejects.toBeTruthy()
    expect(calls).toHaveLength(1)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
