import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { authApi, type UserRead } from '@/lib/api'

interface AuthState {
  accessToken: string | null
  refreshToken: string | null
  user: UserRead | null
  isAuthenticated: () => boolean
  login: (email: string, password: string) => Promise<void>
  refresh: () => Promise<string | null>
  loadUser: () => Promise<void>
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      accessToken: null,
      refreshToken: null,
      user: null,

      isAuthenticated: () => Boolean(get().accessToken),

      login: async (email, password) => {
        const tokens = await authApi.login({ email, password })
        set({
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
        })
        set({ user: await authApi.me() })
      },

      refresh: async () => {
        const rt = get().refreshToken
        if (!rt) return null
        try {
          const tokens = await authApi.refresh(rt)
          set({
            accessToken: tokens.access_token,
            refreshToken: tokens.refresh_token,
          })
          return tokens.access_token
        } catch {
          set({ accessToken: null, refreshToken: null, user: null })
          return null
        }
      },

      loadUser: async () => {
        if (!get().accessToken) return
        try {
          set({ user: await authApi.me() })
        } catch {
          /* handled by the 401 interceptor */
        }
      },

      logout: () => set({ accessToken: null, refreshToken: null, user: null }),
    }),
    {
      name: 'advisor-auth',
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
    },
  ),
)
