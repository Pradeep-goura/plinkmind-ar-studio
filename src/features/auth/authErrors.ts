type ErrorLike = {
  name?: unknown
  code?: unknown
  status?: unknown
  message?: unknown
}

function asErrorLike(error: unknown): ErrorLike {
  return typeof error === 'object' && error !== null ? (error as ErrorLike) : {}
}

/** Map Supabase auth errors and thrown fetch failures to clear user-facing messages. */
export function friendlyAuthError(error: unknown): string {
  const err = asErrorLike(error)
  const name = typeof err.name === 'string' ? err.name.toLowerCase() : ''
  const code = typeof err.code === 'string' ? err.code.toLowerCase() : ''
  const status = typeof err.status === 'number' ? err.status : undefined
  const message = typeof err.message === 'string' ? err.message.toLowerCase() : ''

  if (
    name === 'authretryablefetcherror' ||
    status === 0 ||
    message.includes('failed to fetch') ||
    message.includes('networkerror') ||
    message.includes('network request failed') ||
    message.includes('load failed') ||
    message.includes('fetch failed')
  ) {
    return 'Could not reach the sign-in server. Check your internet, turn off any VPN or ad blocker, or run /diag.'
  }

  if (status === 408 || status === 504 || message.includes('timed out') || message.includes('timeout')) {
    return 'The sign-in server took too long to reply. Run /diag to check the connection.'
  }

  if ((status !== undefined && status >= 500) || code === 'unexpected_failure') {
    return 'The sign-in server is temporarily unavailable (the project may be paused or restarting). Run /diag to check its status.'
  }

  if (code === 'invalid_credentials' || message.includes('invalid login credentials')) {
    return 'Email or password is incorrect.'
  }

  if (code === 'email_not_confirmed' || message.includes('email not confirmed')) {
    return 'Please confirm your email first, then sign in.'
  }

  if (code === 'email_provider_disabled' || message.includes('email logins are disabled')) {
    return 'Email sign-in is disabled on the server. Turn on the Email provider in Supabase Auth.'
  }

  if (code === 'signup_disabled' || message.includes('signups not allowed')) {
    return 'New sign-ups are turned off during the closed beta.'
  }

  if (code === 'user_already_exists' || code === 'email_exists' || message.includes('already registered')) {
    return 'Could not create the account. If you already registered, try signing in.'
  }

  if (code === 'user_banned' || message.includes('banned')) {
    return 'This account is disabled. Contact the Plinkmind team.'
  }

  if (
    code === 'over_request_rate_limit' ||
    code === 'over_email_send_rate_limit' ||
    message.includes('rate limit') ||
    status === 429
  ) {
    return 'Too many attempts or emails sent. Please wait a while and try again.'
  }

  const tag = [code, status !== undefined ? `HTTP ${status}` : ''].filter(Boolean).join(', ')
  return tag
    ? `Something went wrong (${tag}). Run /diag or try again.`
    : 'Something went wrong. Run /diag or try again.'
}