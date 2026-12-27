import { useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { AppHeader, TabBar } from '../../components/app-nav'
import { buttonStyles } from '../../components/button-styles'
import { Empty } from '../../components/empty'
import { Failed } from '../../components/failed'
import { Icon } from '../../components/icon'
import { LoadFailed } from '../../components/load-failed'
import { Loading } from '../../components/loading'
import { Sheet } from '../../components/sheet'
import { bouncy } from '../../lib/motion'
import { sendSwipe, type Answer } from '../discover/api'
import { workLine, type Mine } from '../discover/explain'
import { PersonDetails } from '../discover/person-details'
import { loadMatchScene } from '../matches/load-match-scene'
import { MatchMoment } from '../matches/match-moment'
import { MATCHES_KEY } from '../matches/queries'
import { PersonPhoto } from '../profile/person-photo'
import { useAreas, useMyProfile } from '../profile/queries'
import { VerifiedMark } from '../profile/verified'
import { SavedRooms } from '../rooms/saved-rooms'
import { SafetyActions } from '../safety/safety-actions'
import type { SavedPerson } from './api'
import { SAVED_KEY, useSaved, useSavedIds } from './queries'
import { SaveButton } from './save-button'
import { SavedTabs } from './saved-tabs'

const state = ({ is_match, my_action }: SavedPerson) => {
  if (is_match) return 'You matched'
  if (my_action === 'super') return 'Super key sent'
  return my_action === 'key' ? 'Key sent' : undefined
}

export default function SavedPage() {
  const isRooms = useSearchParams()[0].get('show') === 'rooms'
  return isRooms ? <SavedRooms /> : <SavedPeople />
}

function SavedPeople() {
  const queryClient = useQueryClient()
  const saved = useSaved()
  const ids = useSavedIds()
  const profile = useMyProfile()
  const areas = useAreas().data ?? []
  const [openId, setOpenId] = useState<string>()
  const [matched, setMatched] = useState<SavedPerson>()
  const [message, setMessage] = useState('')

  if (!saved.data || !profile.data) {
    const failed = [saved, profile].filter((query) => query.isError)
    return failed.length ? <LoadFailed onRetry={() => failed.forEach((query) => void query.refetch())} /> : <Loading />
  }
  const { profile: me, preferences, lifestyle } = profile.data
  if (!me?.completed_at || !preferences || !lifestyle) return <Navigate to="/welcome" replace />
  const mine: Mine = { occupation: me.occupation, preferences, lifestyle }

  // Someone who was just removed disappears before the list has loaded again.
  const people = saved.data.filter((person) => !ids.data || ids.data.includes(person.id))
  const hidden = saved.isFetching || !ids.data ? 0 : ids.data.length - people.length
  const open = people.find((person) => person.id === openId)

  const keySent = (person: SavedPerson, answer: Answer) => {
    setOpenId(undefined)
    void queryClient.invalidateQueries({ queryKey: SAVED_KEY })
    if (answer === 'matched') {
      setMessage('')
      setMatched(person)
      void queryClient.invalidateQueries({ queryKey: MATCHES_KEY })
    } else if (answer === 'saved') {
      setMessage(`Key sent to ${person.first_name}. If they send you one too, you match.`)
    } else if (answer === 'limit') {
      setMessage('That’s enough for today. You can send more keys tomorrow.')
    } else {
      setMessage(`${person.first_name} isn’t available any more.`)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <AppHeader />
      <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col px-4 pb-28 sm:px-5 md:pb-12">
        <SavedTabs />
        <p role="status" className="mt-1 font-semibold empty:hidden">
          {message}
        </p>
        {people.length ? (
          <>
            <p className="text-soft mt-1 mb-6">Only you can see this list.</p>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
              {people.map((person, index) => (
                <SavedCard
                  key={person.id}
                  person={person}
                  index={index}
                  onOpen={() => setOpenId(person.id)}
                  onMessage={setMessage}
                />
              ))}
            </ul>
          </>
        ) : (
          <Empty
            title="Nobody saved yet"
            text="Tap the bookmark on someone’s card to keep them here while you think about it."
          >
            <Link to="/discover" className={buttonStyles()}>
              Discover roommates
            </Link>
          </Empty>
        )}
        {hidden > 0 && (
          <p className="text-soft mt-7 text-center text-[15px]">
            {hidden === 1 ? '1 person you saved isn’t' : `${hidden} people you saved aren’t`} available right now. They
            come back here if that changes.
          </p>
        )}
      </main>
      <TabBar />
      {open && (
        <Sheet title={`You and ${open.first_name}`} onClose={() => setOpenId(undefined)}>
          <PersonDetails person={open} mine={mine} areas={areas} />
          <NextStep person={open} onAnswer={(answer) => keySent(open, answer)} />
          <SafetyActions
            person={open}
            onBlocked={(notice) => {
              setOpenId(undefined)
              setMessage(notice)
            }}
          />
        </Sheet>
      )}
      {matched && <MatchMoment me={{ ...me, is_demo: false }} person={matched} onClose={() => setMatched(undefined)} />}
    </div>
  )
}

type CardProps = { person: SavedPerson; index: number; onOpen: () => void; onMessage: (message: string) => void }

function SavedCard({ person, index, onOpen, onMessage }: CardProps) {
  const now = state(person)
  return (
    <motion.li
      initial={{ y: 40, scale: 0.9, opacity: 0 }}
      animate={{ y: 0, scale: 1, opacity: 1 }}
      transition={{ ...bouncy, delay: Math.min(index, 8) * 0.05 }}
      className="relative"
    >
      <button
        type="button"
        onClick={onOpen}
        className="btn flex h-full w-full cursor-pointer flex-col rounded-[26px] bg-white p-2 pb-4 text-left shadow-[0_18px_34px_-22px_rgba(120,60,30,.45)]"
      >
        <span className="relative block aspect-[.95] w-full overflow-hidden rounded-[19px_19px_4px_4px] text-center text-7xl font-extrabold">
          <PersonPhoto person={person} />
          {person.is_demo && (
            <span className="bg-night absolute bottom-2.5 left-2.5 rounded-full px-2.5 py-1 text-[13px] leading-tight font-bold text-white">
              Sample
            </span>
          )}
          <span className="bg-good text-good-ink absolute top-2.5 left-2.5 rounded-full px-2.5 py-1 text-[13px] leading-tight font-bold">
            {person.score}%
          </span>
        </span>
        <span className="grid gap-0.5 px-2 pt-3">
          <b className="text-lg leading-tight font-extrabold break-words">
            {person.first_name}, {person.age} <VerifiedMark kind={person.verified_kind} />
          </b>
          <span className="text-soft text-[14.5px] leading-snug break-words">{workLine(person)}</span>
          {now && <span className="text-brand-deep text-[14.5px] font-bold">{now}</span>}
        </span>
      </button>
      <span className="absolute top-3.5 right-3.5">
        <SaveButton person={person} onMessage={onMessage} />
      </span>
    </motion.li>
  )
}

function NextStep({ person, onAnswer }: { person: SavedPerson; onAnswer: (answer: Answer) => void }) {
  const send = useMutation({
    mutationFn: () => sendSwipe(person.id, 'key'),
    // In case this makes a match: the 3D loads while the answer is on its way.
    onMutate: () => void loadMatchScene().catch(() => {}),
    onSuccess: onAnswer,
    onError: (error) => console.error('Could not send the key', error),
  })
  if (person.is_match) {
    return (
      <Link to={`/chat/${person.id}`} className={`${buttonStyles()} mt-6 w-full`}>
        <Icon name="chat" />
        Chat
      </Link>
    )
  }
  if (person.my_action === 'key' || person.my_action === 'super') {
    return <p className="mt-6 text-center font-semibold">You sent a key. If they send you one too, you match.</p>
  }
  return (
    <div className="mt-6 grid gap-3 text-center">
      {person.my_action === 'pass' && <p>You skipped {person.first_name} before. You can still change your mind.</p>}
      <button type="button" disabled={send.isPending} onClick={() => send.mutate()} className={buttonStyles()}>
        <Icon name="key" />
        {send.isPending ? 'Sending…' : 'Send a key'}
      </button>
      <Failed when={send.isError} />
    </div>
  )
}
