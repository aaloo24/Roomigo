import type { ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { useMatches } from '../features/matches/queries'
import { useRoomRequests } from '../features/rooms/queries'
import { Icon, type IconName } from './icon'
import { PageHeader } from './page-header'

const tabs = [
  { to: '/discover', label: 'Discover', icon: 'star' },
  { to: '/matches', label: 'Matches', icon: 'keyOutline' },
  { to: '/chat', label: 'Chat', icon: 'chat' },
  { to: '/saved', label: 'Saved', icon: 'bookmark' },
  { to: '/profile', label: 'Profile', icon: 'profile' },
] as const satisfies readonly { to: string; label: string; icon: IconName }[]

/** Rooms are a part of Discover. */
function useCurrent() {
  const { pathname } = useLocation()
  const first = `/${pathname.split('/')[1]}`
  return (to: string) => ((first === '/rooms' ? '/discover' : first) === to ? 'page' : undefined)
}

/** New matches, unread messages without the chat that is open, and people who asked about a room. */
function useNews(): Partial<Record<(typeof tabs)[number]['to'], [count: number, meaning: string]>> {
  const { personId } = useParams()
  const others = (useMatches().data ?? []).filter((match) => match.id !== personId)
  const requests = useRoomRequests().data ?? []
  return {
    '/discover': [
      requests.length,
      requests.length === 1 ? 'person asked about your room' : 'people asked about your room',
    ],
    '/matches': [others.filter((match) => match.is_new).length, 'new'],
    '/chat': [others.reduce((sum, match) => sum + match.unread, 0), 'unread'],
  }
}

function Count({ news, className }: { news?: [count: number, meaning: string]; className: string }) {
  if (!news?.[0]) return null
  return (
    <>
      <span
        aria-hidden="true"
        className={`bg-brand-deep grid h-[19px] min-w-[19px] place-items-center rounded-full px-1 text-[11.5px] leading-none font-bold text-white ${className}`}
      >
        {Math.min(news[0], 99)}
      </span>
      <span className="sr-only">{news.join(' ')}, </span>
    </>
  )
}

/** The top bar inside the app. The links show from tablet size up; phones use the TabBar. */
export function AppHeader({ children }: { children?: ReactNode }) {
  const news = useNews()
  const current = useCurrent()
  return (
    <PageHeader>
      <div className="flex items-center gap-2">
        <nav aria-label="App" className="hidden items-center gap-1 md:flex">
          {tabs.map(({ to, label, icon }) => (
            <Link
              key={to}
              to={to}
              aria-current={current(to)}
              className="aria-[current=page]:text-brand-deep flex items-center gap-2 rounded-2xl px-2.5 py-2.5 font-bold lg:px-4 aria-[current=page]:bg-white"
            >
              <Icon name={icon} className="hidden size-5 lg:block" />
              <Count news={news[to as keyof typeof news]} className="order-last" />
              {label}
            </Link>
          ))}
        </nav>
        {children}
      </div>
    </PageHeader>
  )
}

export function TabBar() {
  const news = useNews()
  const current = useCurrent()
  return (
    <nav
      aria-label="App"
      className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-[#f3e4dc] bg-[#fffaf8] px-2 pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))] md:hidden"
    >
      {tabs.map(({ to, label, icon }) => (
        <Link
          key={to}
          to={to}
          aria-current={current(to)}
          className="group aria-[current=page]:text-brand-deep grid min-h-[52px] flex-1 content-center justify-items-center gap-0.5 rounded-xl text-[12.5px] font-semibold aria-[current=page]:font-bold"
        >
          <span className="group-aria-[current=page]:bg-brand relative grid size-[29px] place-items-center rounded-full group-aria-[current=page]:text-white">
            <Icon name={icon} className="size-6 group-aria-[current=page]:size-[18px]" />
            <Count news={news[to as keyof typeof news]} className="absolute -top-1.5 -right-2" />
          </span>
          {label}
        </Link>
      ))}
    </nav>
  )
}
