import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios'

import { useAuthStore } from '@/store/auth'

const baseURL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1'

export const api = axios.create({ baseURL })

// Attach the access token to every request.
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// On a 401, try a single refresh, then replay the original request.
let refreshing: Promise<string | null> | null = null

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined

    if (error.response?.status === 401 && original && !original._retry) {
      original._retry = true
      refreshing ??= useAuthStore.getState().refresh()
      const newToken = await refreshing
      refreshing = null

      if (newToken) {
        original.headers.Authorization = `Bearer ${newToken}`
        return api(original)
      }
      useAuthStore.getState().logout()
    }
    return Promise.reject(error)
  },
)

// ---- API contract types (mirror the backend DTOs) ----

export interface TokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
  expires_in: number
}

export interface UserRead {
  id: string
  email: string
  full_name: string | null
  is_active: boolean
  is_verified: boolean
  roles: string[]
  created_at: string
}

export interface RegisterInput {
  email: string
  password: string
  full_name?: string
}

export const authApi = {
  register: (data: RegisterInput) =>
    api.post<UserRead>('/auth/register', data).then((r) => r.data),
  login: (data: { email: string; password: string }) =>
    api.post<TokenResponse>('/auth/login', data).then((r) => r.data),
  refresh: (refresh_token: string) =>
    api.post<TokenResponse>('/auth/refresh', { refresh_token }).then((r) => r.data),
  logout: (refresh_token: string) =>
    api.post('/auth/logout', { refresh_token }),
  me: () => api.get<UserRead>('/users/me').then((r) => r.data),
}
