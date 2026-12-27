import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { forgetUser, identify, track } from '../../analytics/analytics'
import { getSupabase } from '../../lib/supabase'
import { clearOutbox } from '../chat/outbox'
import { isBackFromGoogle } from './auth-api'
import { explain } from './messages'
import { SessionContext, type Session } from './session'

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ status: 'loading' })
  const queryClient = useQueryClient()

  useEffect(() => {
    let stop = () => {}
    let left = false

    void (async () => {
      const supabase = await getSupabase()
      const cameBack = new URLSearchParams(window.location.search)
      const isReturning = cameBack.has('code') || cameBack.has('error')
      // Finishes a sign-in that came back from Google or from the link in the email.
      const { error } = await supabase.auth.initialize()
      if (left) return
      // A code that is still in the address wasn't used: the link was opened in another browser than it was asked from.
      const unused = new URLSearchParams(window.location.search).has('code')
      const problem = error ? explain(error) : unused ? explain({ code: 'bad_code_verifier' }) : undefined
      if (problem) window.history.replaceState(window.history.state, '', window.location.pathname)
      const isGoogle = isBackFromGoogle()
      if (isReturning && isGoogle) track(problem ? 'google_login_failed' : 'google_login_success')
      else if (isReturning && !problem) track('email_login_success')
      const { data } = supabase.auth.onAuthStateChange((event, current) => {
        if (current) {
          const { id: userId, email = '' } = current.user
          identify(userId)
          // Keep the same object on token refreshes, so nothing re-renders.
          setSession((old) => (old.status === 'in' && old.userId === userId ? old : { status: 'in', userId, email }))
        } else {
          if (event === 'SIGNED_OUT') {
            queryClient.clear()
            clearOutbox()
            forgetUser()
          }
          setSession({ status: 'out', problem: event === 'INITIAL_SESSION' ? problem : undefined })
        }
      })
      stop = () => data.subscription.unsubscribe()
    })().catch((error: unknown) => {
      console.error('Could not start sign-in', error)
      if (!left) setSession({ status: 'failed' })
    })

    return () => {
      left = true
      stop()
    }
  }, [queryClient])

  return <SessionContext value={session}>{children}</SessionContext>
}
