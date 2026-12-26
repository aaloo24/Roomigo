import type { SupabaseClient } from '@supabase/supabase-js'

let client: Promise<SupabaseClient> | undefined

// Loaded on first use, so visitors who only read the landing page never download it.
export function getSupabase(): Promise<SupabaseClient> {
  const url = import.meta.env.VITE_SUPABASE_URL
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY
  if (!url || !key) {
    return Promise.reject(
      new Error('Supabase is not configured. Copy .env.example to .env.local and fill in the two Supabase values.'),
    )
  }
  client ??= import('@supabase/supabase-js').then(
    ({ createClient }) => createClient(url, key),
    (error: unknown) => {
      client = undefined // a failed download must not block the next try
      throw error
    },
  )
  return client
}
