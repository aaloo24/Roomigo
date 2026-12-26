import { Navigate, Outlet, useLocation } from 'react-router'
import { LoadFailed } from '../../components/load-failed'
import { Loading } from '../../components/loading'
import { Live } from '../chat/live'
import { AgreeAgain } from '../legal/agree-again'
import { Paused } from '../safety/paused'
import { useSession } from './session'

export default function RequireSession() {
  const session = useSession()
  const { pathname } = useLocation()
  if (session.status === 'loading') return <Loading />
  if (session.status === 'failed') return <LoadFailed onRetry={() => window.location.reload()} />
  if (session.status === 'out') return <Navigate to="/signin" replace state={{ from: pathname }} />
  return (
    <>
      <Live />
      <Paused>
        <AgreeAgain>
          <Outlet />
        </AgreeAgain>
      </Paused>
    </>
  )
}
