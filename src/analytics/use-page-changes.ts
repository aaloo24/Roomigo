import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { pageChanged } from './analytics'

/** Tells the tools about each new page inside the app. The page the app opened on is reported when they start. */
export function usePageChanges() {
  const { pathname } = useLocation()
  const last = useRef(pathname)
  useEffect(() => {
    if (last.current === pathname) return
    last.current = pathname
    pageChanged()
  }, [pathname])
}
