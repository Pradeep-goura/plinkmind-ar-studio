import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { AuthShell } from '../components/layout/AuthShell'
import { Button } from '../components/ui/Button'
import { Notice } from '../components/ui/Notice'
import { TextField } from '../components/ui/TextField'
import { friendlyAuthError } from '../features/auth/authErrors'
import { useAuth } from '../features/auth/useAuth'
import { SIGNUPS_OPEN } from '../lib/config'
import { isSupabaseConfigured, supabase } from '../lib/supabase/client'
import { firstError, registerSchema } from '../lib/validation/forms'

export function RegisterPage() {
  const { user } = useAuth()
  const [error, setError] = useState('')
  const [checkEmail, setCheckEmail] = useState(false)
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to="/dashboard" replace />
  if (!SIGNUPS_OPEN) {
    return (
      <AuthShell
        eyebrow="Closed Beta Access"
        title="Spatial WebAR built for"
        accent="creators."
        subtitle="Create interactive product twins, QR activations, and browser AR with zero native app."
      >
        <p className="text-eyebrow">Closed beta</p>
        <h1 className="mt-2 text-2xl font-medium text-white">Registration is invite-only</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#b2b0b7]">
          Plinkmind AR Studio is in closed beta. Workspace accounts are provisioned by the Plinkmind team.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/sign-in" className="btn-flash px-5 py-2.5 text-sm font-medium">
            Sign in -&gt;
          </Link>
          <a
            href="https://plinkmind.tech/"
            target="_blank"
            rel="noreferrer"
            className="btn-ice px-5 py-2.5 text-sm font-medium"
          >
            Request beta invite
          </a>
        </div>
      </AuthShell>
    )
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const parsed = registerSchema.safeParse({
      name: String(form.get('name') ?? ''),
      email: String(form.get('email') ?? ''),
      password: String(form.get('password') ?? ''),
      confirm: String(form.get('confirm') ?? ''),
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
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: { data: { full_name: parsed.data.name } },
      })

      if (signUpError) {
        setError(friendlyAuthError(signUpError))
      } else if (!data.session) {
        setCheckEmail(true)
      }
    } catch (caught) {
      setError(friendlyAuthError(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      eyebrow="New Creator Account"
      title="Launch WebAR experiences in"
      accent="minutes."
      subtitle="Upload GLBs, author interactions & lighting, and share one scannable AR link everywhere."
    >
      <p className="text-eyebrow">New creator</p>
      <h1 className="mt-2 text-2xl font-medium text-white">Create your workspace</h1>
      <form className="mt-6 space-y-4" onSubmit={(event) => void handleSubmit(event)}>
        <TextField id="name" name="name" label="Full name" autoComplete="name" required />
        <TextField id="email" name="email" type="email" label="Email" autoComplete="email" required />
        <TextField
          id="password"
          name="password"
          type="password"
          label="Password (at least 8 characters)"
          autoComplete="new-password"
          required
          minLength={8}
        />
        <TextField
          id="confirm"
          name="confirm"
          type="password"
          label="Confirm password"
          autoComplete="new-password"
          required
          minLength={8}
        />
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Creating account...' : 'Create Studio Account ->'}
        </Button>
      </form>

      {error && (
        <div className="mt-4">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
      {checkEmail && (
        <div className="mt-4">
          <Notice tone="info" title="Check your email">
            We sent a confirmation link. Open it, then sign in.
          </Notice>
        </div>
      )}

      <p className="mt-6 border-t border-white/10 pt-4 text-sm text-[#b2b0b7]">
        Already registered?{' '}
        <Link to="/sign-in" className="font-medium text-[#dd8bf6] hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  )
}
