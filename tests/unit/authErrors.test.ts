import { describe, expect, it } from 'vitest'
import { friendlyAuthError } from '../../src/features/auth/authErrors'

describe('friendlyAuthError', () => {
  it('explains wrong email or password', () => {
    expect(friendlyAuthError({ message: 'Invalid login credentials', status: 400 })).toBe(
      'Email or password is incorrect.',
    )
    expect(friendlyAuthError({ message: 'Bad request', code: 'invalid_credentials', status: 400 })).toBe(
      'Email or password is incorrect.',
    )
  })

  it('explains unconfirmed email and disabled email login', () => {
    expect(friendlyAuthError({ message: 'Email not confirmed', status: 400 })).toBe(
      'Please confirm your email first, then sign in.',
    )
    expect(friendlyAuthError({ message: 'Email logins are disabled', code: 'email_provider_disabled', status: 400 })).toContain(
      'Email sign-in is disabled',
    )
  })

  it('explains closed-beta signup lock and duplicate registration', () => {
    expect(friendlyAuthError({ message: 'Signups not allowed for this instance', code: 'signup_disabled' })).toContain(
      'closed beta',
    )
    expect(friendlyAuthError({ message: 'User already registered', status: 422 })).toContain(
      'already registered',
    )
  })

  it('explains rate limits', () => {
    expect(friendlyAuthError({ message: 'Email rate limit exceeded', status: 429 })).toContain(
      'Too many attempts',
    )
  })

  it('explains unreachable network and paused/5xx servers', () => {
    expect(friendlyAuthError(new TypeError('Failed to fetch'))).toContain('Could not reach the sign-in server')
    expect(friendlyAuthError({ name: 'AuthRetryableFetchError', message: 'Load failed', status: 0 })).toContain(
      'Could not reach the sign-in server',
    )
    expect(friendlyAuthError({ message: 'Service unavailable', status: 503 })).toContain(
      'temporarily unavailable',
    )
  })

  it('includes safe code or status on unknown errors instead of hiding everything', () => {
    const msg = friendlyAuthError({ message: 'Odd error', code: 'some_code', status: 418 })
    expect(msg).toContain('some_code')
    expect(msg).toContain('HTTP 418')
  })
})
