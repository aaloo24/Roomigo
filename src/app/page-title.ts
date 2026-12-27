import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { site } from '../config/site'

const titles: Record<string, string> = {
  signin: 'Sign in',
  goodbye: 'Goodbye',
  discover: 'Discover',
  rooms: 'Rooms',
  matches: 'Matches',
  chat: 'Chat',
  saved: 'Saved',
  settings: 'Settings',
  reports: 'Reports',
  admin: 'Founder dashboard',
  welcome: 'Create your profile',
  profile: 'Your profile',
  quiz: 'Roommate quiz',
  privacy: 'How we use your information',
  terms: 'Terms of use',
}

export const pageTitle = (pathname: string) => {
  const [, first = ''] = pathname.split('/')
  return first ? `${titles[first] ?? 'Page not found'} | ${site.name}` : `${site.name} | ${site.tagline}`
}

/** Names each screen in the browser tab, the history and for screen readers. */
export function usePageTitle() {
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = pageTitle(pathname)
  }, [pathname])
}
