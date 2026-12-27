import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { trackOnce } from '../../analytics/analytics'
import { AppHeader, TabBar } from '../../components/app-nav'
import { buttonStyles } from '../../components/button-styles'
import { Empty } from '../../components/empty'
import { Icon } from '../../components/icon'
import { LoadFailed } from '../../components/load-failed'
import { site } from '../../config/site'
import { DiscoverTabs } from '../discover/discover-tabs'
import { FoundState } from '../matches/found-state'
import { useFound } from '../matches/queries'
import type { Area } from '../profile/api'
import { countRoomFilters, readFilters, writeFilters, type RoomFilters } from './filters'
import { kinds, type Kind } from './options'
import { useRoomRequests, useRooms } from './queries'
import { RoomGrid } from './room-card'
import { RoomFiltersSheet } from './room-filters-sheet'
import { WithMe } from './with-me'

export default function RoomsPage() {
  return <WithMe>{({ areas }) => <Rooms areas={areas} />}</WithMe>
}

function Rooms({ areas }: { areas: Area[] }) {
  const [address, setAddress] = useSearchParams()
  const filters = readFilters(address)
  const count = countRoomFilters(filters)
  const hasFound = !!useFound().data
  const waiting = useRoomRequests().data?.length ?? 0
  const [isFiltering, setIsFiltering] = useState(false)
  const { state } = useLocation() as { state: { notice?: string } | null }
  const [message, setMessage] = useState(state?.notice ?? '')
  const [openedAt] = useState(() => `${Date.now()}`)
  useEffect(() => trackOnce(openedAt, 'rooms_opened'), [openedAt])

  const change = (next: RoomFilters) => {
    setIsFiltering(false)
    setMessage('')
    setAddress(writeFilters(next), { replace: true })
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <AppHeader>
        <button
          type="button"
          onClick={() => setIsFiltering(true)}
          aria-label={count ? `Filters, ${count} on` : 'Filters'}
          className="btn relative grid size-12 cursor-pointer place-items-center rounded-2xl bg-white"
        >
          <Icon name="filter" />
          {count > 0 && (
            <span className="bg-brand-deep absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full text-[13px] font-bold text-white">
              {count}
            </span>
          )}
        </button>
      </AppHeader>
      <DiscoverTabs />
      <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col px-4 pb-28 sm:px-5 md:pb-12">
        <div className="mt-2 mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-[clamp(28px,4.4vw,40px)]">Rooms in {site.launchCity}</h1>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/rooms/mine"
              className="btn flex min-h-12 items-center gap-2 rounded-2xl bg-white px-4 font-bold whitespace-nowrap"
            >
              My rooms
              {waiting > 0 && (
                <span className="bg-brand-deep grid h-6 min-w-6 place-items-center rounded-full px-1.5 text-[13px] text-white">
                  {waiting}
                  <span className="sr-only"> waiting for an answer</span>
                </span>
              )}
            </Link>
            <Link to="/rooms/new" className={buttonStyles({ className: 'min-h-12 rounded-2xl px-4 pr-5' })}>
              <Icon name="plus" />
              Post
            </Link>
          </div>
        </div>
        {hasFound ? (
          <FoundState />
        ) : (
          <>
            <KindFilter kind={filters.kind} onChange={(kind) => change({ ...filters, kind })} />
            <p role="status" className="mb-3 font-semibold empty:hidden">
              {message}
            </p>
            <Feed
              filters={filters}
              areas={areas}
              onMessage={setMessage}
              onClear={() => change({ nearby: false, amenities: [], sort: filters.sort })}
            />
          </>
        )}
      </main>
      <TabBar />
      {isFiltering && <RoomFiltersSheet filters={filters} onChange={change} onClose={() => setIsFiltering(false)} />}
    </div>
  )
}

function KindFilter({ kind, onChange }: { kind?: Kind; onChange: (kind?: Kind) => void }) {
  const options: [Kind | undefined, string][] = [
    [undefined, 'All'],
    ...Object.entries(kinds).map(([value, { filter }]) => [value as Kind, filter] as [Kind, string]),
  ]
  return (
    <div
      role="group"
      aria-label="What to show"
      className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
    >
      {options.map(([value, text]) => (
        <button
          key={text}
          type="button"
          aria-pressed={kind === value}
          onClick={() => onChange(value)}
          className="btn aria-pressed:border-brand min-h-11 flex-none cursor-pointer rounded-full border-[1.5px] border-transparent bg-white px-4 text-[15px] font-bold aria-pressed:shadow-[inset_0_0_0_1px_var(--color-brand)]"
        >
          {text}
        </button>
      ))}
    </div>
  )
}

type FeedProps = {
  filters: RoomFilters
  areas: Area[]
  onMessage: (message: string) => void
  onClear: () => void
}

function Feed({ filters, areas, onMessage, onClear }: FeedProps) {
  const feed = useRooms(filters)
  if (feed.isPending) return <FeedLoading />
  if (!feed.data) return <LoadFailed onRetry={() => void feed.refetch()} />
  // A room that was added while scrolling moves the others down, so one can come twice.
  const rooms = [...new Map(feed.data.pages.flat().map((room) => [room.id, room])).values()]
  if (!rooms.length) {
    return countRoomFilters(filters) || filters.kind ? (
      <Empty title="No rooms like that right now" text="Loosen a filter or two to see more.">
        <button type="button" onClick={onClear} className={buttonStyles()}>
          Clear filters
        </button>
      </Empty>
    ) : (
      <Empty
        title="No rooms here yet"
        text="Be the first. Say what you have or what you’re looking for, and the right people can find you."
      >
        <Link to="/rooms/new" className={buttonStyles()}>
          Post a room
        </Link>
      </Empty>
    )
  }
  return (
    <>
      <RoomGrid rooms={rooms} areas={areas} onMessage={onMessage} />
      {feed.hasNextPage && (
        <button
          type="button"
          disabled={feed.isFetchingNextPage}
          onClick={() => void feed.fetchNextPage()}
          className={buttonStyles({ tone: 'plain', className: 'mx-auto mt-7' })}
        >
          {feed.isFetchingNextPage ? 'Loading…' : 'Show more'}
        </button>
      )}
      {feed.isFetchNextPageError && (
        <p role="alert" className="mt-3 text-center font-semibold text-[#b91c1c]">
          That didn’t work. Check your internet connection and try again.
        </p>
      )}
    </>
  )
}

function FeedLoading() {
  return (
    <div role="status" className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
      <span className="sr-only">Looking for rooms</span>
      {[1, 2, 3].map((n) => (
        <div key={n} className="grid gap-3 rounded-[30px] bg-white p-2 pb-6 motion-safe:animate-pulse">
          <span className="aspect-[1.35] rounded-[23px_23px_4px_4px] bg-[#fbe3d6]" />
          <span className="mx-3 h-6 w-32 rounded-full bg-[#f3e4dc]" />
          <span className="mx-3 h-5 w-48 rounded-full bg-[#f3e4dc]" />
          <span className="mx-3 h-4 w-40 rounded-full bg-[#f7efec]" />
        </div>
      ))}
    </div>
  )
}
