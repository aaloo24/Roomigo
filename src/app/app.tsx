import { MotionConfig } from 'framer-motion'
import { StrictMode, type ReactNode } from 'react'
import { CrashScreen } from './crash-screen'
import { AppRoutes } from './routes'

type Props = { router: (routes: ReactNode) => ReactNode }

/** The whole app. The browser and the build (prerender.tsx) bring their own router. */
export function App({ router }: Props) {
  return (
    <StrictMode>
      <MotionConfig reducedMotion="user">
        <CrashScreen>{router(<AppRoutes />)}</CrashScreen>
      </MotionConfig>
    </StrictMode>
  )
}
