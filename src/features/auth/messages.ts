const messages: Record<string, string> = {
  otp_expired: 'That code is wrong or has expired. Check it, or send a new one.',
  over_email_send_rate_limit: 'Too many emails were sent. Wait a few minutes and try again.',
  over_request_rate_limit: 'Too many tries. Wait a few minutes and try again.',
  email_address_not_authorized: 'We can’t send email to this address yet. Use Google or another address.',
  email_address_invalid: 'That email address doesn’t work. Check it and try again.',
  access_denied: 'You left Google before finishing. Try again when you’re ready.',
  bad_code_verifier: 'Open the link in the same browser you started in, or type the code from the email.',
  flow_state_not_found: 'That sign-in link was already used or is too old. Send a new email.',
  flow_state_expired: 'That sign-in link is too old. Send a new email.',
  provider_disabled: 'Google sign-in isn’t ready yet. Use your email instead.',
}

/** Turns an error from Supabase sign-in into something a person can act on. */
export function explain(error: unknown): string {
  const { code, name, details } = (error ?? {}) as {
    code?: string
    name?: string
    details?: { code?: string; error?: string }
  }
  if (name === 'AuthPKCECodeVerifierMissingError') return messages.bad_code_verifier!
  if (name === 'AuthRetryableFetchError')
    return 'We couldn’t reach the server. Check your internet connection and try again.'
  return (
    [code, details?.code, details?.error].map((key) => key && messages[key]).find(Boolean) ||
    'Something went wrong while signing you in. Please try again.'
  )
}
