import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Notice } from '../components/ui/Notice'
import { TextField } from '../components/ui/TextField'
import { friendlyAuthError } from '../features/auth/authErrors'
import { useAuth } from '../features/auth/useAuth'
import { SIGNUPS_OPEN } from '../lib/config'
import { isSupabaseConfigured, supabase } from '../lib/supabase/client'
import { firstError, signInSchema } from '../lib/validation/forms'

export function SignInPage() {
  const { user } = useAuth()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/dashboard" replace />

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const parsed = signInSchema.safeParse({
      email: String(form.get('email') ?? ''),
      password: String(form.get('password') ?? ''),
    })
    if (!parsed.success) {
      setError(firstError(parsed.error))
      return
    }
    if (!isSupabaseConfigured) {
      setError('Supabase is not configured. Check .env.local and restart npm run dev.')
      return
    }

    setBusy(true)
    setError('')
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword(parsed.data)
      if (signInError) setError(friendlyAuthError(signInError))
    } catch (caught) {
      setError(friendlyAuthError(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="border-flash mx-auto mt-6 max-w-md rounded-[1.75rem] p-8">
      <p className="text-eyebrow">Studio access</p>
      <h1 className="mt-2 text-2xl font-medium text-white">Sign in to continue</h1>
      <p className="mt-1 text-sm text-[#b2b0b7]">Access your projects, 3D scenes, and published links.</p>

      <form className="mt-6 space-y-4" onSubmit={(event) => void handleSubmit(event)}>
        <TextField id="email" name="email" type="email" label="Email" autoComplete="email" required />
        <TextField
          id="password"
          name="password"
          type="password"
          label="Password"
          autoComplete="current-password"
          required
        />
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Signing in...' : 'Sign in'}
        </Button>
      </form>

      {error && (
        <div className="mt-4 space-y-2">
          <Notice tone="error">{error}</Notice>
          <p className="text-xs">
            <Link to="/diag" className="font-medium text-[#dd8bf6] underline">
              Run device &amp; network check (/diag)
            </Link>
          </p>
        </div>
      )}

      <div className="mt-6 space-y-2 border-t border-white/10 pt-4 text-sm text-[#b2b0b7]">
        <p>
          <Link to="/forgot-password" className="font-medium text-[#dd8bf6] hover:underline">
            Forgot password?
          </Link>
        </p>
        {SIGNUPS_OPEN && (
          <p>
            No account yet?{' '}
            <Link to="/register" className="font-medium text-[#dd8bf6] hover:underline">
              Create an account
            </Link>
          </p>
        )}
      </div>
    </div>
  )
}
