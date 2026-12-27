import { getSupabase } from '../../lib/supabase'

const GOOGLE_STARTED = 'google-started'

/** Whether this visit is the way back from Google. Answers once. */
export function isBackFromGoogle() {
  const isBack = sessionStorage.getItem(GOOGLE_STARTED) !== null
  sessionStorage.removeItem(GOOGLE_STARTED)
  return isBack
}

const returnTo = () => `${window.location.origin}/signin`

export async function sendCode(email: string) {
  const supabase = await getSupabase()
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: returnTo() } })
  if (error) throw error
}

export async function checkCode(email: string, token: string) {
  const supabase = await getSupabase()
  const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' })
  if (error) throw error
}

export async function goToGoogle() {
  sessionStorage.setItem(GOOGLE_STARTED, '1')
  const supabase = await getSupabase()
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: returnTo(), queryParams: { prompt: 'select_account' } },
  })
  if (error) throw error
}

export async function signOut() {
  const supabase = await getSupabase()
  // Only this device. Works offline too.
  const { error } = await supabase.auth.signOut({ scope: 'local' })
  if (error) throw error
}

export async function signOutEverywhere() {
  const supabase = await getSupabase()
  const { error } = await supabase.auth.signOut({ scope: 'global' })
  if (error) throw error
}

/** Google is offered only once it is switched on in the Supabase dashboard; before that it leads to an error page. */
export async function isGoogleReady(): Promise<boolean> {
  const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/settings`, {
    headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? '' },
  })
  if (!response.ok) throw new Error(`Sign-in settings: ${response.status}`)
  const settings = (await response.json()) as { external?: { google?: boolean } }
  return settings.external?.google === true
}

/** Google refuses to sign people in inside the browsers built into these apps. */
export const isInAppBrowser = (userAgent = navigator.userAgent) =>
  /Instagram|FBAN|FBAV|Snapchat|LinkedInApp|Line\/|; wv\)/.test(userAgent)
