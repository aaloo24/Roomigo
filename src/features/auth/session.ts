import { createContext, useContext } from 'react'

export type Session =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'out'; problem?: string }
  | { status: 'in'; userId: string; email: string }

export const SessionContext = createContext<Session>({ status: 'loading' })

export const useSession = () => useContext(SessionContext)

/** For screens inside RequireSession, where someone is always signed in. */
export function useUser() {
  const session = useSession()
  if (session.status !== 'in') throw new Error('useUser needs a signed-in person')
  return session
}
