import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { site } from '../config/site'
import { Logo } from './logo'

export function PageHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-4 px-5 py-5">
      <Link to="/" aria-label={`${site.name} home page`} className="rounded-xl [&_.logo-mark]:size-9 [&_b]:text-2xl">
        <Logo />
      </Link>
      {children}
    </header>
  )
}
