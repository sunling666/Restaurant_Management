import axios, { type AxiosError, type AxiosRequestHeaders } from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
  withCredentials: false,
})

const CSRF_SAFE_METHODS = new Set(['post', 'put', 'patch', 'delete'])
api.interceptors.request.use((config) => {
  const method = (config.method || '').toLowerCase()
  if (CSRF_SAFE_METHODS.has(method)) {
    if (!config.headers) config.headers = {} as AxiosRequestHeaders
    const set = (k: string, v: string) => {
      const hdrs = config.headers as AxiosRequestHeaders & { set?: (k: string, v: string) => void }
      if (typeof hdrs.set === 'function') hdrs.set(k, v)
      else (hdrs as Record<string, string>)[k] = v
    }
    set('X-Requested-With', 'XMLHttpRequest')
  }
  const blocked = /(SECRET|PASSWORD|TOKEN|KEY)/i
  if (config.headers) {
    const hdrs = config.headers as Record<string, unknown>
    for (const k of Object.keys(hdrs)) {
      if (blocked.test(k)) delete hdrs[k]
    }
  }
  return config
})

api.interceptors.response.use(
  (resp) => resp,
  (error: AxiosError<any>) => {
    const status = error?.response?.status
    const pathname = typeof window !== 'undefined' ? window.location.pathname : ''
    if (status === 401 && pathname !== '/login') {
      try { localStorage.removeItem('token'); localStorage.removeItem('user') } catch {}
      if (typeof window !== 'undefined') window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api as typeof api
