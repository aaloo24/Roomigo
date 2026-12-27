import { useEffect } from 'react'
import { Link, useLocation } from 'react-router'
import { buttonStyles } from '../../components/button-styles'
import { Empty } from '../../components/empty'
import { PageHeader } from '../../components/page-header'
import { site } from '../../config/site'
import { signOut } from '../auth/auth-api'

export default function GoodbyePage() {
  const mustSignOut = !!(useLocation().state as { signOut?: boolean } | null)?.signOut
  useEffect(() => {
    if (!mustSignOut) return
    signOut().catch((error: unknown) => console.error('The old session is still on this device', error))
  }, [mustSignOut])

  return (
    <div className="flex min-h-dvh flex-col bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <PageHeader />
      <main className="flex flex-1 px-5 pb-16">
        <Empty
          heading="h1"
          title="Your account is deleted"
          text={`Thank you for trying ${site.name}. If you need a roommate again, you’re welcome back.`}
        >
          <Link to="/" className={buttonStyles({ tone: 'plain' })}>
            Go to the home page
          </Link>
        </Empty>
      </main>
    </div>
  )
}
