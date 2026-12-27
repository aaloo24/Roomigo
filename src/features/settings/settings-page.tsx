import { useMutation } from '@tanstack/react-query'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { isConfigured } from '../../analytics/analytics'
import { AnalyticsChoice } from '../../analytics/analytics-choice'
import { Contact } from '../../components/contact'
import { Failed } from '../../components/failed'
import { Icon, type IconName } from '../../components/icon'
import { PageHeader } from '../../components/page-header'
import { site } from '../../config/site'
import { showDate, todayInIndia } from '../../lib/dates'
import { signOutEverywhere } from '../auth/auth-api'
import { useUser } from '../auth/session'
import { SignOutButton } from '../auth/sign-out-button'
import { useMyProfile } from '../profile/queries'
import { useBlocked, useIsAdmin, useUnblock } from '../safety/queries'
import { DeleteSheet } from './delete-sheet'
import { EmailBlock } from './email-block'

function Block({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="rounded-[28px] bg-white p-6 sm:p-7">
      <h2 className="mb-3 flex items-center gap-3 text-xl">
        <Icon name={icon} className="text-brand size-6" />
        {title}
      </h2>
      {children}
    </section>
  )
}

const quiet = 'min-h-11 cursor-pointer rounded-xl px-3.5 text-left font-bold underline'

export default function SettingsPage() {
  const { email } = useUser()
  const isComplete = !!useMyProfile().data?.profile?.completed_at
  const isAdmin = useIsAdmin().data
  const [isDeleting, setIsDeleting] = useState(false)
  const everywhere = useMutation({
    mutationFn: signOutEverywhere,
    onError: (error) => console.error('Could not sign out everywhere', error),
  })

  return (
    <div className="min-h-dvh bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <PageHeader>
        <Link to="/profile" className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 font-bold">
          <Icon name="left" />
          My profile
        </Link>
      </PageHeader>
      <main className="mx-auto grid max-w-[720px] grid-cols-[minmax(0,1fr)] gap-4 px-4 pb-20 sm:px-5">
        <h1 className="mb-1 text-[clamp(30px,5vw,44px)]">Settings</h1>
        {isAdmin && (
          <Block icon="bars" title="Founder dashboard">
            <p className="mb-2">Users, matches, chats and who comes back.</p>
            <Link to="/admin/analytics" className="font-bold underline">
              Open the dashboard
            </Link>
          </Block>
        )}
        {isAdmin && (
          <Block icon="flag" title="Reports">
            <p className="mb-2">You can read reports from members and decide what happens.</p>
            <Link to="/reports" className="font-bold underline">
              Read reports
            </Link>
          </Block>
        )}
        {isComplete && (
          <Block icon="shield" title="College or work badge">
            <EmailBlock />
          </Block>
        )}
        <Block icon="lock" title="Blocked people">
          <BlockedList />
        </Block>
        {isConfigured && (
          <Block icon="shield" title="Analytics">
            <AnalyticsChoice />
          </Block>
        )}
        <Block icon="user" title="Your account">
          <p className="mb-2 break-words">
            Signed in as <b>{email}</b>
          </p>
          <div className="-ml-3.5 grid justify-items-start">
            <SignOutButton />
            <button
              type="button"
              disabled={everywhere.isPending}
              onClick={() => everywhere.mutate()}
              className="min-h-11 cursor-pointer rounded-xl px-3.5 text-left font-bold"
            >
              Sign out on every device
            </button>
          </div>
          <Failed when={everywhere.isError} />
        </Block>
        <Block icon="x" title="Delete account">
          <p>Deletes everything {site.name} knows about you.</p>
          <div className="-ml-3.5">
            <button type="button" onClick={() => setIsDeleting(true)} className={`${quiet} text-[#b91c1c]`}>
              Delete my account
            </button>
          </div>
        </Block>
        <p className="text-soft mt-2 text-[15px]">
          <Link to="/privacy" className="underline">
            How we use your information
          </Link>
          {' · '}
          <Link to="/terms" className="underline">
            Terms of use
          </Link>
          <Contact before=" · Write to" after="" />
        </p>
      </main>
      {isDeleting && <DeleteSheet onClose={() => setIsDeleting(false)} />}
    </div>
  )
}

function BlockedList() {
  const blocked = useBlocked()
  const unblock = useUnblock()
  if (blocked.isError) return <p>We couldn’t load this. Check your internet connection.</p>
  if (!blocked.data) return <p role="status">Loading…</p>
  if (!blocked.data.length) {
    return <p>You haven’t blocked anyone. To block someone, open their details from their card or your chat.</p>
  }
  return (
    <>
      <ul className="grid divide-y divide-[#f3e4dc]">
        {blocked.data.map((person) => (
          <li key={person.id} className="flex items-center justify-between gap-4 py-2">
            <span className="min-w-0 break-words">
              <b>{person.first_name}</b>
              <span className="text-soft text-[15px]">, {showDate(todayInIndia(new Date(person.blocked_at)))}</span>
            </span>
            <button
              type="button"
              disabled={unblock.isPending}
              onClick={() => unblock.mutate(person.id)}
              aria-label={`Unblock ${person.first_name}`}
              className={quiet}
            >
              Unblock
            </button>
          </li>
        ))}
      </ul>
      <Failed when={unblock.isError} />
    </>
  )
}
