import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

export type Supabase = SupabaseClient<Database>

let client: Promise<Supabase> | undefined

// Loaded on first use, so visitors who only read the landing page never download it.
export function getSupabase(): Promise<Supabase> {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) {
    return Promise.reject(
      new Error('Supabase is not configured. Copy .env.example to .env.local and fill in the two Supabase values.'),
    )
  }
  client ??= import('@supabase/supabase-js').then(
    ({ createClient }) => createClient<Database>(url, key, { auth: { flowType: 'pkce' } }),
    (error: unknown) => {
      client = undefined // a failed download must not block the next try
      throw error
    },
  )
  return client
}

/** A second sign-in beside the normal one. It lives in memory only and never touches the person's own session. */
export async function createSideClient(): Promise<Supabase> {
  const { createClient } = await import('@supabase/supabase-js')
  return createClient<Database>(import.meta.env.VITE_SUPABASE_URL!, import.meta.env.VITE_SUPABASE_ANON_KEY!, {
    auth: { storageKey: 'side', persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}
