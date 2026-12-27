import { useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { trackOnce } from '../../analytics/analytics'
import { buttonStyles } from '../../components/button-styles'
import { Icon } from '../../components/icon'
import { Sheet } from '../../components/sheet'
import { useUser } from '../auth/session'
import type { Mine } from '../discover/explain'
import { PersonDetails } from '../discover/person-details'
import type { Match } from '../matches/api'
import { FoundSheet } from '../matches/found-sheet'
import { useMatchedPerson } from '../matches/queries'
import type { Area } from '../profile/api'
import { Avatar } from '../profile/person-photo'
import { VerifiedMark } from '../profile/verified'
import { SafetyActions } from '../safety/safety-actions'
import type { Message, Thread } from './api'
import { Composer } from './composer'
import { queue, retry, useOutbox, type Pending } from './outbox'
import { sender, useEarlier, useReadChat, useThread } from './queries'
import { isSameDay, showDay, showTime } from './times'
import { useOnline } from './use-online'

type Props = { match: Match; mine: Mine; areas: Area[] }

export function Conversation({ match, mine, areas }: Props) {
  const queryClient = useQueryClient()
  const thread = useThread(match.match_id)
  const isOnline = useOnline(match.id, !match.is_demo)
  const [open, setOpen] = useState<'person' | 'found'>()
  const send = sender(queryClient)
  const navigate = useNavigate()

  useMarkAsRead(match, !!thread.data)
  const { match_id: matchId, is_demo: isDemo } = match
  const [wasNew] = useState(match.is_new)
  const [openedAt] = useState(() => Date.now())
  useEffect(() => {
    if (wasNew) trackOnce(matchId, 'match_opened', { sample: isDemo })
    trackOnce(`${matchId} ${openedAt}`, 'chat_opened', { sample: isDemo })
  }, [matchId, isDemo, wasNew, openedAt])

  return (
    <section aria-label={`Chat with ${match.first_name}`} className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex flex-none items-center gap-1.5 border-b border-[#f3e4dc] px-3 py-3 sm:px-5">
        <Link
          to="/chat"
          aria-label="Back to all chats"
          className="grid size-11 place-items-center rounded-full lg:hidden"
        >
          <Icon name="left" className="size-7" />
        </Link>
        <button
          type="button"
          onClick={() => setOpen('person')}
          className="mr-auto flex min-w-0 cursor-pointer items-center gap-3 rounded-2xl text-left"
        >
          <Avatar person={match} className="size-[52px] text-2xl" />
          <span className="grid min-w-0">
            <span className="flex items-center gap-1.5">
              <h1 className="truncate text-[21px]">{match.first_name}</h1>
              <VerifiedMark kind={match.verified_kind} />
            </span>
            <span role="status" className="text-soft flex items-center gap-1.5 text-sm font-semibold">
              {match.is_demo ? (
                'Sample person'
              ) : isOnline ? (
                <span className="flex items-center gap-1.5 text-[#157a30]">
                  <i className="size-2.5 rounded-full bg-[#1fae3f]" />
                  Online
                </span>
              ) : (
                `${match.score}% match`
              )}
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => setOpen('person')}
          aria-label={`About ${match.first_name}`}
          className="grid size-11 cursor-pointer place-items-center rounded-full"
        >
          <Icon name="dots" className="size-7" />
        </button>
      </header>

      {thread.data ? (
        <Log match={match} thread={thread.data} onRetry={() => void retry(match.match_id, send)} />
      ) : (
        <div role="status" className="grid flex-1 place-content-center justify-items-center gap-4 p-6 text-center">
          {thread.isError ? (
            <>
              <p>We couldn’t load your messages. Check your internet connection.</p>
              <button type="button" onClick={() => void thread.refetch()} className={buttonStyles({ tone: 'plain' })}>
                Try again
              </button>
            </>
          ) : (
            <>
              <Icon name="chat" className="text-brand size-12 motion-safe:animate-pulse" />
              <span className="sr-only">Loading messages</span>
            </>
          )}
        </div>
      )}
      <Composer name={match.first_name} onSend={(body) => void queue(match.match_id, body, send)} />

      {open === 'person' && (
        <Sheet title={`You and ${match.first_name}`} onClose={() => setOpen(undefined)}>
          <AboutPerson match={match} mine={mine} areas={areas} />
          <button
            type="button"
            onClick={() => setOpen('found')}
            className={`${buttonStyles({ tone: 'plain' })} mt-6 w-full`}
          >
            <Icon name="home" />I found my roommate
          </button>
          <SafetyActions
            person={match}
            matchId={match.match_id}
            onBlocked={(notice) => void navigate('/chat', { replace: true, state: { notice } })}
          />
        </Sheet>
      )}
      {open === 'found' && <FoundSheet matchId={match.match_id} onClose={() => setOpen(undefined)} />}
    </section>
  )
}

/** While the chat is on screen, everything in it counts as read. */
function useMarkAsRead({ match_id, is_new, unread }: Match, isLoaded: boolean) {
  const { mutate } = useReadChat()
  const hasNews = isLoaded && (is_new || unread > 0)
  useEffect(() => {
    if (!hasNews) return
    const read = () => {
      if (document.visibilityState === 'visible') mutate(match_id)
    }
    read()
    document.addEventListener('visibilitychange', read)
    return () => document.removeEventListener('visibilitychange', read)
  }, [hasNews, unread, match_id, mutate])
}

function AboutPerson({ match, mine, areas }: Props) {
  const person = useMatchedPerson(match.match_id)
  if (person.data) return <PersonDetails person={person.data} mine={mine} areas={areas} />
  return (
    <p role="status" className="py-10 text-center">
      {person.isError ? 'We couldn’t load this. Close it and try again.' : 'Loading…'}
    </p>
  )
}

type Item = Pick<Message, 'id' | 'body' | 'created_at'> & {
  isMine: boolean
  state?: Pending['state']
  /** Arrived while the chat was open, so it springs in. */
  isFresh: boolean
}

const MINUTES_TOGETHER = 5
const areTogether = (a: Item | undefined, b: Item | undefined) =>
  !!a &&
  !!b &&
  a.isMine === b.isMine &&
  isSameDay(a.created_at, b.created_at) &&
  Math.abs(Date.parse(b.created_at) - Date.parse(a.created_at)) < MINUTES_TOGETHER * 60_000

function Log({ match, thread, onRetry }: { match: Match; thread: Thread; onRetry: () => void }) {
  const { userId } = useUser()
  const pending = useOutbox((state) => state.pending)
  const earlier = useEarlier(match.match_id)
  const box = useRef<HTMLDivElement>(null)
  const [firstNew] = useState(() => (thread.messages.at(-1)?.seq ?? 0) + 1)
  const [isAtEnd, setIsAtEnd] = useState(true)

  const items = useMemo<Item[]>(() => {
    const arrived = new Set(thread.messages.map((message) => message.id))
    return [
      ...thread.messages.map(({ id, body, created_at, sender_id, seq }) => ({
        id,
        body,
        created_at,
        isMine: sender_id === userId,
        isFresh: seq >= firstNew,
      })),
      ...pending
        .filter((one) => one.matchId === match.match_id && !arrived.has(one.id))
        .map((one) => ({ ...one, isMine: true, isFresh: true })),
    ]
  }, [thread, pending, userId, firstNew, match.match_id])

  const last = items.at(-1)
  const failed = items.find((item) => item.state === 'failed' || item.state === 'too_fast')?.state
  const toEnd = () => box.current?.scrollTo({ top: 0 })
  // Your own message always scrolls into view. Someone else's only when you are already at the end.
  const lastOwnId = last?.isMine ? last.id : undefined
  useEffect(() => {
    if (lastOwnId) toEnd()
  }, [lastOwnId])
  const [seenId, setSeenId] = useState(last?.id)
  if (isAtEnd && last?.id !== seenId) setSeenId(last?.id)

  return (
    <div className="relative min-h-0 flex-1">
      {/* Reversed, so the browser keeps the end in place when the keyboard opens or earlier messages load above. */}
      <div
        ref={box}
        tabIndex={0}
        role="region"
        aria-label="Messages"
        onScroll={(event) => setIsAtEnd(event.currentTarget.scrollTop > -80)}
        className="flex h-full flex-col-reverse overflow-y-auto overscroll-contain"
      >
        <div className="flex min-h-full flex-none flex-col px-4 pt-5 pb-4 sm:px-6">
          {thread.hasEarlier && (
            <button
              type="button"
              disabled={earlier.isPending}
              onClick={() => earlier.mutate()}
              className="mx-auto mb-4 cursor-pointer rounded-xl px-4 py-2.5 font-bold underline"
            >
              {earlier.isPending ? 'Loading…' : earlier.isError ? 'Try loading again' : 'Show earlier messages'}
            </button>
          )}
          {!thread.hasEarlier && (
            <p className="mx-auto mb-5 flex max-w-[30em] gap-2.5 rounded-2xl bg-[#feeace] px-4 py-3 text-[14.5px] leading-snug">
              <Icon name="lock" className="mt-0.5 size-5" />
              <span>
                You and {match.first_name} matched {showDay(match.matched_at).toLowerCase()}. Stay safe: see the flat
                and meet in person before you pay anyone a deposit.
              </span>
            </p>
          )}
          <div role="log" aria-label="Messages">
            <ol className="grid">
              {items.map((item, index) => {
                const before = items[index - 1]
                const startsDay = !before || !isSameDay(before.created_at, item.created_at)
                const isFirst = !areTogether(before, item)
                const isLast = !areTogether(item, items[index + 1])
                return (
                  <li key={item.id} className={isFirst ? 'mt-4 first:mt-0' : 'mt-1.5'}>
                    {startsDay && (
                      <p className="text-soft mb-4 text-center text-[13.5px] font-semibold">
                        {showDay(item.created_at)}
                      </p>
                    )}
                    <motion.div
                      initial={item.isFresh ? { y: 36, scale: 0.7, opacity: 0 } : false}
                      animate={{ y: 0, scale: 1, opacity: 1 }}
                      transition={{ type: 'spring', stiffness: 170, damping: 17 }}
                      className={`flex gap-3 ${item.isMine ? 'origin-bottom-right justify-end' : 'origin-bottom-left'}`}
                    >
                      {!item.isMine &&
                        (isFirst ? (
                          <Avatar person={match} className="mt-1 size-11 text-lg" />
                        ) : (
                          <span className="w-11 flex-none" />
                        ))}
                      <div className={`max-w-[min(78%,30em)] min-w-0 ${item.isMine ? 'grid justify-items-end' : ''}`}>
                        <p
                          className={`w-fit max-w-full rounded-[20px] px-4 py-3 text-[16.5px] leading-normal break-words whitespace-pre-line ${item.isMine ? 'bg-[#d04400] font-semibold text-white' : 'bg-[#f1ecec]'} ${item.state && item.state !== 'sent' ? 'opacity-75' : ''}`}
                        >
                          <span className="sr-only">{item.isMine ? 'You: ' : `${match.first_name}: `}</span>
                          {item.body}
                        </p>
                        {item.state === 'sending' ? (
                          <span className="mx-3 mt-1.5 text-[13px] text-[#5f5964]">Sending…</span>
                        ) : item.state === 'failed' || item.state === 'too_fast' ? (
                          <span className="mx-3 mt-1.5 text-[13px] font-semibold text-[#b91c1c]">Not sent</span>
                        ) : (
                          isLast && (
                            <time dateTime={item.created_at} className="mx-3 mt-1.5 block text-[13px] text-[#5f5964]">
                              {showTime(item.created_at)}
                            </time>
                          )
                        )}
                      </div>
                    </motion.div>
                  </li>
                )
              })}
            </ol>
          </div>
          {failed && (
            <p role="alert" className="mt-3 text-right text-[14.5px] font-semibold">
              {failed === 'too_fast'
                ? 'You’re writing very fast. Wait a minute, then '
                : 'We’ll send it when you’re back online, or '}
              <button type="button" onClick={onRetry} className="text-brand-deep cursor-pointer underline">
                try again
              </button>
            </p>
          )}
          {match.has_found && (
            <p className="mx-auto mt-6 max-w-[26em] text-center text-[15px] font-semibold">
              {match.first_name} found a roommate and isn’t looking any more.
            </p>
          )}
        </div>
      </div>
      {!isAtEnd && last?.id !== seenId && (
        <button
          type="button"
          onClick={toEnd}
          className="btn bg-night absolute bottom-3 left-1/2 -translate-x-1/2 cursor-pointer rounded-full px-5 py-2.5 text-[15px] font-bold text-white"
        >
          New messages
        </button>
      )}
    </div>
  )
}
