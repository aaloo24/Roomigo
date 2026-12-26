import type { ReactNode } from 'react'
import { NavLink } from 'react-router'
import { Icon, type IconName } from './icon'
import { PageHeader } from './page-header'

// Matches, Chat and Saved join this list when they are built.
const tabs = [
  { to: '/discover', label: 'Discover', icon: 'star' },
  { to: '/profile', label: 'Profile', icon: 'profile' },
] as const satisfies readonly { to: string; label: string; icon: IconName }[]

/** The top bar inside the app. The links show from tablet size up; phones use the TabBar. */
export function AppHeader({ children }: { children?: ReactNode }) {
  return (
    <PageHeader>
      <div className="flex items-center gap-2">
        <nav aria-label="App" className="hidden items-center gap-1 md:flex">
          {tabs.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              className="aria-[current=page]:text-brand-deep flex items-center gap-2 rounded-2xl px-4 py-2.5 font-bold aria-[current=page]:bg-white"
            >
              <Icon name={icon} className="size-5" />
              {label}
            </NavLink>
          ))}
        </nav>
        {children}
      </div>
    </PageHeader>
  )
}

export function TabBar() {
  return (
    <nav
      aria-label="App"
      className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-[#f3e4dc] bg-[#fffaf8] px-2 pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))] md:hidden"
    >
      {tabs.map(({ to, label, icon }) => (
        <NavLink
          key={to}
          to={to}
          className="group aria-[current=page]:text-brand-deep grid min-h-[52px] flex-1 content-center justify-items-center gap-0.5 rounded-xl text-[12.5px] font-semibold aria-[current=page]:font-bold"
        >
          <span className="group-aria-[current=page]:bg-brand grid size-[29px] place-items-center rounded-full group-aria-[current=page]:text-white">
            <Icon name={icon} className="size-6 group-aria-[current=page]:size-[18px]" />
          </span>
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
