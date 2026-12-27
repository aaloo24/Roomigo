import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useEffectEvent, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { track, trackOnce } from '../../analytics/analytics'
import { AppHeader, TabBar } from '../../components/app-nav'
import { buttonStyles } from '../../components/button-styles'
import { Empty } from '../../components/empty'
import { Icon, type IconName } from '../../components/icon'
import { LoadFailed } from '../../components/load-failed'
import { Loading } from '../../components/loading'
import { Sheet } from '../../components/sheet'
import { site } from '../../config/site'
import { bouncy } from '../../lib/motion'
import type { Area } from '../profile/api'
import { MatchMoment } from '../matches/match-moment'
import { loadMatchScene } from '../matches/load-match-scene'
import { MATCHES_KEY, useFound, useSetFound } from '../matches/queries'
import { useAreas, useMyProfile } from '../profile/queries'
import { BLOCKED_KEY } from '../safety/queries'
import { SafetyActions } from '../safety/safety-actions'
import { BATCH, countFilters, noFilters, restartSamples, sendSwipe, type Action, type Person } from './api'
import { Deck } from './deck'
import type { Mine } from './explain'
import { FiltersSheet } from './filters-sheet'
import { PersonDetails } from './person-details'
import { DECK_KEY, SUPER_KEY, useDeck, useFilters, useSampleSwipes, useSaveFilters, useSuperKey } from './queries'
import { SuperSheet } from './super-sheet'

export default function DiscoverPage() {
  const profile = useMyProfile()
  const areas = useAreas()
  if (!profile.data) return profile.isError ? <LoadFailed onRetry={() => void profile.refetch()} /> : <Loading />
  const { profile: me, preferences, lifestyle } = profile.data
  if (!me?.completed_at || !preferences || !lifestyle) return <Navigate to="/welcome" replace />
  return <Discover me={me} mine={{ occupation: me.occupation, preferences, lifestyle }} areas={areas.data ?? []} />
}

type Me = { id: string; first_name: string; photo_path: string | null }
const swipeEvent = { pass: 'swipe_left', key: 'swipe_right', super: 'super_like' } as const
type Swipe = { person: Person; action: Action; note?: string }

function Discover({ me, mine, areas }: { me: Me; mine: Mine; areas: Area[] }) {
  const queryClient = useQueryClient()
  const deck = useDeck()
  const filters = useFilters()
  const superKey = useSuperKey()
  const found = useFound()
  const [decided, setDecided] = useState<ReadonlySet<string>>(new Set())
  const [waiting, setWaiting] = useState(0)
  const [lastAction, setLastAction] = useState<Action>('key')
  const [message, setMessage] = useState('')
  const [matched, setMatched] = useState<Person[]>([])
  const [openedAt] = useState(() => `${Date.now()}`)
  const [open, setOpen] = useState<'why' | 'filters' | 'super'>()

  const people = deck.data?.filter((person) => !decided.has(person.id)) ?? []
  const top = people[0]
  const filterCount = countFilters(filters.data ?? noFilters)

  const save = useMutation({
    mutationFn: ({ person, action, note }: Swipe) => sendSwipe(person.id, action, note),
    onMutate: () => setWaiting((count) => count + 1),
    onSettled: () => setWaiting((count) => count - 1),
    onSuccess: (answer, { person, action }) => {
      const about = { score: person.score, sample: person.is_demo }
      if (answer === 'saved' || answer === 'matched') track(swipeEvent[action], about)
      if (answer === 'matched') track('match_created', about)
      if (action === 'super') void queryClient.invalidateQueries({ queryKey: SUPER_KEY })
      if (answer === 'matched') {
        setMatched((people) => [...people, person])
        setMessage('')
        void queryClient.invalidateQueries({ queryKey: MATCHES_KEY })
      }
      if (answer === 'super_used') bringBack(person, 'You’ve used today’s super key. You get a new one tomorrow.')
      if (answer === 'limit') bringBack(person, 'That’s enough for today. Come back tomorrow for more people.')
    },
    onError: (error, { person }) => {
      console.error('Could not save the swipe', error)
      bringBack(person, `We couldn’t save that, so ${person.first_name} is back. Check your internet connection.`)
    },
  })

  const bringBack = (person: Person, why: string) => {
    setDecided((ids) => new Set([...ids].filter((id) => id !== person.id)))
    setMessage(why)
  }

  const act = (person: Person, action: Action, note?: string) => {
    if (person.id !== top?.id) return
    setLastAction(action)
    setDecided((ids) => new Set(ids).add(person.id))
    setOpen(undefined)
    const sent = `${action === 'super' ? 'Super key' : 'Key'} sent to ${person.first_name}.`
    setMessage(
      action === 'pass'
        ? `You skipped ${person.first_name}. They are never told.`
        : `${sent} If they send you one too, you match.`,
    )
    // In case this makes a match: the 3D loads while the answer is on its way.
    if (action !== 'pass') void loadMatchScene().catch(() => {})
    save.mutate({ person, action, note })
  }

  const removed = (person: Person, notice: string) => {
    setLastAction('pass')
    setDecided((ids) => new Set(ids).add(person.id))
    setOpen(undefined)
    setMessage(notice)
  }

  const askSuper = () => {
    if (superKey.data === false) setMessage('You’ve used today’s super key. You get a new one tomorrow.')
    else setOpen('super')
  }

  // Loads more before the deck runs out, once every swipe is saved.
  const runsLow = deck.data?.length === BATCH && people.length <= 5 && waiting === 0
  const { refetch, isFetching, isError } = deck
  useEffect(() => {
    if (runsLow && !isFetching && !isError) void refetch()
  }, [runsLow, isFetching, isError, refetch])

  useEffect(() => trackOnce(openedAt, 'discover_screen_opened'), [openedAt])
  useEffect(() => {
    if (!deck.data?.length) return
    trackOnce(`${deck.dataUpdatedAt}`, 'compatibility_calculated', {
      people: deck.data.length,
      best_score: Math.max(...deck.data.map((person) => person.score)),
    })
  }, [deck.data, deck.dataUpdatedAt])
  useEffect(() => {
    if (top && !found.data) trackOnce(top.id, 'profile_card_viewed', { score: top.score, sample: top.is_demo })
  }, [top, found.data])

  const onKey = useEffectEvent((event: KeyboardEvent) => {
    const busy = open || matched.length || event.repeat || event.altKey || event.ctrlKey || event.metaKey
    if (busy || !top || (event.target as Element).closest('input, textarea, select, dialog')) return
    if (event.key === 'ArrowRight') act(top, 'key')
    if (event.key === 'ArrowLeft') act(top, 'pass')
  })
  useEffect(() => {
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const hasFound = !!found.data
  const isLoading = deck.isPending || (!top && isFetching)

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <AppHeader>
        <button
          type="button"
          disabled={!filters.data}
          onClick={() => setOpen('filters')}
          aria-label={filterCount ? `Filters, ${filterCount} on` : 'Filters'}
          className="btn relative grid size-12 cursor-pointer place-items-center rounded-2xl bg-white"
        >
          <Icon name="filter" />
          {filterCount > 0 && (
            <span className="bg-brand-deep absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full text-[13px] font-bold text-white">
              {filterCount}
            </span>
          )}
        </button>
      </AppHeader>
      <main
        className={`mx-auto grid w-full max-w-[1120px] flex-1 gap-8 px-4 pb-[84px] sm:px-5 md:pb-8 ${top && !hasFound ? 'lg:grid-cols-[minmax(0,1fr)_400px]' : ''}`}
      >
        <h1 className="sr-only">Discover roommates in {site.launchCity}</h1>
        <section
          aria-label="People"
          className="flex min-w-0 flex-col lg:sticky lg:top-3 lg:h-[max(520px,calc(100dvh-108px))] lg:max-h-[720px]"
        >
          {hasFound ? (
            <Found />
          ) : top ? (
            <>
              <div className="relative min-h-[380px] flex-1 lg:max-h-[570px]">
                <Deck
                  people={people}
                  mine={mine}
                  areas={areas}
                  lastAction={lastAction}
                  onAction={act}
                  onWhy={() => setOpen('why')}
                  onMessage={setMessage}
                />
              </div>
              <div className="mt-6 flex justify-center gap-[15px]">
                <Round icon="x" label={`Skip ${top.first_name}`} onClick={() => act(top, 'pass')} index={0} />
                <Round
                  icon="star"
                  label={`Send ${top.first_name} a super key`}
                  onClick={askSuper}
                  index={1}
                  className={superKey.data === false ? 'text-[#b9aca5]' : 'text-[#fd8a12]'}
                />
                <Round
                  icon="key"
                  label={`Send ${top.first_name} a key`}
                  onClick={() => act(top, 'key')}
                  index={2}
                  className="bg-brand text-white shadow-[0_14px_26px_-8px_rgba(254,92,6,.7)]"
                />
                <Round
                  icon="bolt"
                  label={`Why you match with ${top.first_name}`}
                  onClick={() => setOpen('why')}
                  index={3}
                  className="text-[#7a35e8]"
                  phoneOnly
                />
              </div>
            </>
          ) : isLoading ? (
            <DeckLoading />
          ) : deck.isError ? (
            <LoadFailed onRetry={() => void refetch()} />
          ) : (
            <NobodyLeft
              hasFilters={filterCount > 0}
              onFilters={() => setOpen('filters')}
              onRestart={() => {
                setDecided(new Set())
                setMessage('')
              }}
            />
          )}
          <p role="status" className="mx-auto mt-3 min-h-12 max-w-[26em] text-center text-[15px] font-semibold">
            {message}
          </p>
        </section>
        {top && !hasFound && (
          <aside aria-label={`About ${top.first_name}`} className="hidden lg:block">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={top.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                className="rounded-[34px] bg-white p-7"
              >
                <h2 className="mb-4 text-center text-xl">You and {top.first_name}</h2>
                <PersonDetails person={top} mine={mine} areas={areas} />
                <SafetyActions person={top} onBlocked={(notice) => removed(top, notice)} />
              </motion.div>
            </AnimatePresence>
          </aside>
        )}
      </main>
      <TabBar />
      {open === 'why' && top && (
        <Sheet title={`You and ${top.first_name}`} onClose={() => setOpen(undefined)}>
          <PersonDetails person={top} mine={mine} areas={areas} />
          <SafetyActions person={top} onBlocked={(notice) => removed(top, notice)} />
        </Sheet>
      )}
      {open === 'super' && top && (
        <SuperSheet
          name={top.first_name}
          onSend={(note) => act(top, 'super', note)}
          onClose={() => setOpen(undefined)}
        />
      )}
      {matched[0] && (
        <MatchMoment
          key={matched[0].id}
          me={{ ...me, is_demo: false }}
          person={matched[0]}
          onClose={() => setMatched((people) => people.slice(1))}
        />
      )}
      {open === 'filters' && filters.data && (
        <FiltersSheet
          saved={filters.data}
          hasFlat={mine.preferences.flat_status === 'have'}
          onClose={() => setOpen(undefined)}
        />
      )}
    </div>
  )
}

type RoundProps = {
  icon: IconName
  label: string
  onClick: () => void
  index: number
  className?: string
  phoneOnly?: boolean
}

function Round({ icon, label, onClick, index, className = 'text-[#4b4b58]', phoneOnly }: RoundProps) {
  return (
    <motion.span
      initial={{ y: 40, scale: 0.4, opacity: 0 }}
      animate={{ y: 0, scale: 1, opacity: 1 }}
      transition={{ ...bouncy, delay: 0.15 + index * 0.06 }}
      className={phoneOnly ? 'lg:hidden' : undefined}
    >
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        className={`btn grid size-[62px] cursor-pointer place-items-center rounded-full shadow-[0_12px_24px_-10px_rgba(140,70,30,.35)] ${className.includes('bg-') ? '' : 'bg-white'} ${className}`}
      >
        <Icon name={icon} className={icon === 'key' ? 'size-9' : 'size-[30px]'} />
      </button>
    </motion.span>
  )
}

function DeckLoading() {
  return (
    <div role="status" className="relative min-h-[380px] flex-1 lg:max-h-[570px]">
      <span className="sr-only">Looking for people</span>
      <div className="absolute inset-0 mx-auto flex max-h-[540px] w-[min(332px,84vw)] rotate-[4.4deg] flex-col gap-3 rounded-[30px] bg-white p-2 pb-6 motion-safe:animate-pulse">
        <span className="flex-1 rounded-[23px_23px_4px_4px] bg-[#fbe3d6]" />
        <span className="mx-3 h-6 w-36 rounded-full bg-[#f3e4dc]" />
        <span className="mx-3 h-4 w-48 rounded-full bg-[#f3e4dc]" />
        <span className="mx-3 h-8 w-56 rounded-xl bg-[#f7efec]" />
      </div>
    </div>
  )
}

function Found() {
  const setFound = useSetFound()
  return (
    <Empty
      title="You found your roommate"
      text="Congratulations! You’re hidden from discovery, and your chats stay open. Plans changed? You can start again at any time."
    >
      <button
        type="button"
        disabled={setFound.isPending}
        onClick={() => setFound.mutate('again')}
        className={buttonStyles()}
      >
        Look again
      </button>
      {setFound.isError && (
        <p role="alert" className="font-semibold text-[#b91c1c]">
          That didn’t work. Check your internet connection and try again.
        </p>
      )}
    </Empty>
  )
}

type NobodyProps = { hasFilters: boolean; onFilters: () => void; onRestart: () => void }

function NobodyLeft({ hasFilters, onFilters, onRestart }: NobodyProps) {
  const queryClient = useQueryClient()
  const clear = useSaveFilters()
  const samples = useSampleSwipes()
  const restart = useMutation({
    mutationFn: restartSamples,
    onSuccess: () => {
      void queryClient.resetQueries({ queryKey: DECK_KEY })
      void queryClient.invalidateQueries({ queryKey: SUPER_KEY })
      void queryClient.invalidateQueries({ queryKey: MATCHES_KEY })
      void queryClient.invalidateQueries({ queryKey: BLOCKED_KEY })
      onRestart()
    },
    onError: (error) => console.error('Could not bring the sample people back', error),
  })
  const failed = (clear.isError || restart.isError) && (
    <p role="alert" className="font-semibold text-[#b91c1c]">
      That didn’t work. Check your internet connection and try again.
    </p>
  )
  const again = !!samples.data && (
    <button
      type="button"
      disabled={restart.isPending}
      onClick={() => restart.mutate()}
      className="cursor-pointer rounded-xl px-4 py-2.5 font-bold underline"
    >
      Testing: bring the sample people back
    </button>
  )

  if (hasFilters) {
    return (
      <Empty title="Nobody left with these filters" text="Loosen a filter or two to meet more people.">
        <button type="button" onClick={onFilters} className={buttonStyles()}>
          Change filters
        </button>
        <button
          type="button"
          disabled={clear.isPending}
          onClick={() => clear.mutate(noFilters)}
          className="cursor-pointer rounded-xl px-4 py-2.5 font-bold underline"
        >
          Clear all filters
        </button>
        {again}
        {failed}
      </Empty>
    )
  }
  return (
    <Empty
      title="You’ve met everyone for now"
      text="When someone new could be a fit, they show up here. Adding areas or widening your dates and budget can bring more people."
    >
      <Link to="/profile/edit/search" className={buttonStyles()}>
        Edit my search
      </Link>
      {again}
      {failed}
    </Empty>
  )
}
