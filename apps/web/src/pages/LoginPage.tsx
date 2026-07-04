import { type FormEvent, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { AxiosError } from 'axios'

import { authApi } from '@/lib/api'
import { useAuthStore } from '@/store/auth'

export function LoginPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const login = useAuthStore((s) => s.login)
  const navigate = useNavigate()

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setLoading(true)
    try {
      if (mode === 'register') {
        await authApi.register({
          email,
          password,
          full_name: fullName || undefined,
        })
      }
      await login(email, password)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      const detail = (err as AxiosError<{ detail?: string }>)?.response?.data
        ?.detail
      setError(detail ?? 'Something went wrong. Is the API running?')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-primary text-lg font-bold text-white">
            A
          </div>
          <h1 className="text-lg font-semibold">Smart Investment Advisor</h1>
          <p className="text-sm text-muted">AI decision support for XTB</p>
        </div>

        <form
          onSubmit={submit}
          className="space-y-3 rounded-lg border border-border bg-surface p-6"
        >
          {mode === 'register' && (
            <Field
              label="Full name"
              value={fullName}
              onChange={setFullName}
              type="text"
              placeholder="Ana Investor"
            />
          )}
          <Field
            label="Email"
            value={email}
            onChange={setEmail}
            type="email"
            placeholder="you@example.com"
            required
          />
          <Field
            label="Password"
            value={password}
            onChange={setPassword}
            type="password"
            placeholder="••••••••"
            required
          />

          {error && (
            <p className="rounded border border-sell/40 bg-sell/10 px-3 py-2 text-xs text-sell">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-md bg-primary py-2 text-sm font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-60"
          >
            {loading
              ? 'Please wait…'
              : mode === 'login'
                ? 'Log in'
                : 'Create account'}
          </button>

          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login')
              setError(null)
            }}
            className="w-full text-center text-xs text-muted hover:text-text"
          >
            {mode === 'login'
              ? "Don't have an account? Register"
              : 'Already have an account? Log in'}
          </button>
        </form>

        <p className="mt-4 text-center text-[10px] leading-relaxed text-muted">
          This platform provides decision support only and never executes trades.
          Nothing here is investment advice.
        </p>
      </div>
    </div>
  )
}

interface FieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  type: string
  placeholder?: string
  required?: boolean
}

function Field({ label, value, onChange, type, placeholder, required }: FieldProps) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-muted">{label}</span>
      <input
        type={type}
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text placeholder:text-muted focus:border-primary focus:outline-none"
      />
    </label>
  )
}
