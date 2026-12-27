import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { LoadFailed } from '../../components/load-failed'
import { Loading } from '../../components/loading'
import { useMe, type Me } from './use-me'

/** Shows a room screen once the signed-in person's own profile is here and finished. */
export function WithMe({ children }: { children: (me: Me) => ReactNode }) {
  const me = useMe()
  if (me.state === 'loading') return <Loading />
  if (me.state === 'failed') return <LoadFailed onRetry={me.retry} />
  if (me.state === 'unfinished') return <Navigate to="/welcome" replace />
  return children(me)
}
