import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: `${BASE_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
})

// ── Request interceptor: attach access token ──────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

// ── Response interceptor: auto-refresh on 401 ────────────────────────
let isRefreshing = false
let failedQueue = []

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error)
    else prom.resolve(token)
  })
  failedQueue = []
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`
            return api(originalRequest)
          })
          .catch((err) => Promise.reject(err))
      }

      originalRequest._retry = true
      isRefreshing = true

      const refreshToken = localStorage.getItem('refresh_token')

      if (!refreshToken) {
        localStorage.clear()
        window.location.href = '/login'
        return Promise.reject(error)
      }

      try {
        const { data } = await axios.post(`${BASE_URL}/api/auth/refresh/`, {
          refresh: refreshToken,
        })
        const newAccess = data.access
        localStorage.setItem('access_token', newAccess)
        api.defaults.headers.common.Authorization = `Bearer ${newAccess}`
        processQueue(null, newAccess)
        originalRequest.headers.Authorization = `Bearer ${newAccess}`
        return api(originalRequest)
      } catch (refreshError) {
        processQueue(refreshError, null)
        localStorage.clear()
        window.location.href = '/login'
        return Promise.reject(refreshError)
      } finally {
        isRefreshing = false
      }
    }

    return Promise.reject(error)
  },
)

// ── Auth ──────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data)     => api.post('/auth/register/', data),
  login:    (data)     => api.post('/auth/login/', data),
  me:       ()         => api.get('/auth/me/'),
  characters: ()       => api.get('/auth/characters/'),
  loginBonus: ()       => api.post('/xp/bonus-login/'),
}

// ── Transactions ──────────────────────────────────────────────────────
export const transactionsAPI = {
  list:       (params) => api.get('/transactions/', { params }),
  create:     (data)   => api.post('/transactions/', data),
  update:     (id, d)  => api.put(`/transactions/${id}/`, d),
  patch:      (id, d)  => api.patch(`/transactions/${id}/`, d),
  remove:     (id)     => api.delete(`/transactions/${id}/`),
  summary:    (params) => api.get('/transactions/summary/', { params }),
  categories: ()       => api.get('/transactions/categories/'),
}

// ── Goals ─────────────────────────────────────────────────────────────
export const goalsAPI = {
  list:     ()         => api.get('/goals/'),
  create:   (data)     => api.post('/goals/', data),
  update:   (id, d)    => api.put(`/goals/${id}/`, d),
  remove:   (id)       => api.delete(`/goals/${id}/`),
  complete: (id)       => api.post(`/goals/${id}/complete/`),
}

// ── AI ────────────────────────────────────────────────────────────────
export const aiAPI = {
  fala: (data) => api.post('/ai/fala/', data),
}

export default api
