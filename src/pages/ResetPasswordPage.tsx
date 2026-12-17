import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthShell } from '../components/layout/AuthShell'
import { Button } from '../components/ui/Button'
import { Notice } from '../components/ui/Notice'
import { TextField } from '../components/ui/TextField'
import { friendlyAuthError } from '../features/auth/authErrors'
import { useAuth } from '../features/auth/useAuth'
import { supabase } from '../lib/supabase/client'
import { firstError, newPasswordSchema } from '../lib/validation/forms'

export function ResetPasswordPage() {
  const { user, loading } = useAuth()
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const parsed = newPasswordSchema.safeParse({
      password: String(form.get('password') ?? ''),
      confirm: String(form.get('confirm') ?? ''),
    })
    if (!parsed.success) {
      setError(firstError(parsed.error))
      return
    }

    setBusy(true)
    setError('')
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password: parsed.data.password })
      if (updateError) {
        setError(
          updateError.status && updateError.status < 500
            ? 'Could not update the password. The link may have expired.'
            : friendlyAuthError(updateError),
        )
      } else {
        setDone(true)
      }
    } catch (caught) {
      setError(friendlyAuthError(caught))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <p role="status" className="p-8 text-sm text-[#b2b0b7]">Loading...</p>

  return (
    <AuthShell
      eyebrow="Account Security"
      title="Set a fresh key for"
      accent="Plinkmind Studio."
      subtitle="Choose a strong password (8+ characters) to unlock your studio workspace."
    >
      <p className="text-eyebrow">Account security</p>
      <h1 className="mt-2 text-2xl font-medium text-white">Choose a new password</h1>

      {!user ? (
        <div className="mt-4 space-y-4">
          <Notice tone="warning" title="Reset link needed">
            Open this page from the link in your password reset email. The link may have expired.
          </Notice>
          <p className="text-sm">
            <Link to="/forgot-password" className="font-medium text-[#dd8bf6] hover:underline">
              Send a new link
            </Link>
          </p>
        </div>
      ) : done ? (
        <div className="mt-4 space-y-4">
          <Notice tone="success">Your password was updated.</Notice>
          <p className="text-sm">
            <Link to="/dashboard" className="font-medium text-[#dd8bf6] hover:underline">
              Go to dashboard
            </Link>
          </p>
        </div>
      ) : (
        <form className="mt-6 space-y-4" onSubmit={(event) => void handleSubmit(event)}>
          <TextField
            id="password"
            name="password"
            type="password"
            label="New password (at least 8 characters)"
            autoComplete="new-password"
            required
            minLength={8}
          />
          <TextField
            id="confirm"
            name="confirm"
            type="password"
            label="Confirm new password"
            autoComplete="new-password"
            required
            minLength={8}
          />
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Saving...' : 'Update password'}
          </Button>
        </form>
      )}

      {error && (
        <div className="mt-4">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
    </AuthShell>
  )
}
