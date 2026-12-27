import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { buttonStyles } from '../../components/button-styles'
import { Contact } from '../../components/contact'
import { Empty } from '../../components/empty'
import { PageHeader } from '../../components/page-header'
import { site } from '../../config/site'
import { SignOutButton } from '../auth/sign-out-button'
import { useIsPaused } from './queries'

/** Tells someone that their account is paused. The database enforces it; this only explains the empty screens. */
export function Paused({ children }: { children: ReactNode }) {
  const paused = useIsPaused()
  const { pathname } = useLocation()
  if (!paused.data || pathname === '/settings') return children
  return (
    <div className="flex min-h-dvh flex-col bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <PageHeader>
        <SignOutButton />
      </PageHeader>
      <main className="flex flex-1 px-5 pb-16">
        <Empty
          heading="h1"
          title="Your account is paused"
          text={`Someone at ${site.name} read a report about your account and paused it. Until that is lifted, nobody can see you or write to you, and you can’t see others.`}
        >
          <p className="empty:hidden">
            <Contact before="If you think this is wrong, write to" />
          </p>
          <Link to="/settings" className={buttonStyles({ tone: 'plain' })}>
            Settings
          </Link>
        </Empty>
      </main>
    </div>
  )
}
