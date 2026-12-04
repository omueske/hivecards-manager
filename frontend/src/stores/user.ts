import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getToken, setToken as setInMemoryToken, clearToken } from '../auth/token'
import { scheduleRefresh, cancelRefresh, initRefreshCallbacks } from '../auth/tokenRefresh'

export const useUserStore = defineStore('user', () => {
  const token = ref<string | null>(getToken())

  function setToken(t: string) {
    token.value = t
    try {
      setInMemoryToken(t)
    } catch {
      // ignore
    }
    scheduleRefresh(t)
  }

  function clear() {
    token.value = null
    try {
      clearToken()
    } catch {
      // ignore
    }
    cancelRefresh()
    localStorage.removeItem('hc_has_refresh')
  }

  // Register callbacks so the refresh module can update the store token
  // without importing the store (avoids circular deps). The redirect to the
  // login page on an expired session is done by the refresh module itself.
  initRefreshCallbacks(
    (newToken) => { token.value = newToken },
    () => { token.value = null },
  )

  return { token, setToken, clear }
})
