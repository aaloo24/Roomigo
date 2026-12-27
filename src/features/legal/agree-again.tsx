import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { buttonStyles } from '../../components/button-styles'
import { Empty } from '../../components/empty'
import { Failed } from '../../components/failed'
import { PageHeader } from '../../components/page-header'
import { site } from '../../config/site'
import { useUser } from '../auth/session'
import { SignOutButton } from '../auth/sign-out-button'
import { agree, mustAgreeAgain } from './api'

/** Asks members to agree when the terms or the privacy page have changed. Settings stay open, to delete the account. */
export function AgreeAgain({ children }: { children: ReactNode }) {
  const { userId } = useUser()
  const { pathname } = useLocation()
  const queryClient = useQueryClient()
  const queryKey = ['must-agree', userId]
  const mustAgree = useQuery({ queryKey, queryFn: () => mustAgreeAgain(userId) })
  const accept = useMutation({
    mutationFn: () => agree(userId),
    onSuccess: () => queryClient.setQueryData(queryKey, false),
    onError: (error) => console.error('Could not save the agreement', error),
  })

  if (!mustAgree.data || pathname === '/settings') return children
  return (
    <div className="flex min-h-dvh flex-col bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <PageHeader>
        <SignOutButton />
      </PageHeader>
      <main className="flex flex-1 px-5 pb-16">
        <Empty
          heading="h1"
          title="Our rules have changed"
          text={`Please read them and agree to keep using ${site.name}. If you don’t agree, you can delete your account in Settings.`}
        >
          <p className="flex flex-wrap justify-center gap-x-6 gap-y-2 font-bold">
            <Link to="/terms" target="_blank" className="py-1 underline">
              Terms of use
            </Link>
            <Link to="/privacy" target="_blank" className="py-1 underline">
              How we use your information
            </Link>
          </p>
          <button type="button" disabled={accept.isPending} onClick={() => accept.mutate()} className={buttonStyles()}>
            {accept.isPending ? 'Saving…' : 'I agree'}
          </button>
          <Failed when={accept.isError} />
          <Link to="/settings" className="rounded-xl px-4 py-2.5 font-bold underline">
            Settings
          </Link>
        </Empty>
      </main>
    </div>
  )
}
