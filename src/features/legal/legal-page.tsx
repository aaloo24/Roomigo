import type { ReactNode } from 'react'
import { PageHeader } from '../../components/page-header'
import { showDate } from '../../lib/dates'

export type Part = [title: string, lines: string[]]

type Props = { title: string; version: string; parts: Part[]; children: ReactNode }

export function LegalPage({ title, version, parts, children }: Props) {
  return (
    <div className="min-h-dvh bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <PageHeader />
      <main className="mx-auto max-w-[760px] px-5 pb-20">
        <h1 className="text-[clamp(32px,6vw,48px)]">{title}</h1>
        <p className="text-soft mt-2">Version of {showDate(version)}</p>
        {parts.map(([heading, lines]) => (
          <section key={heading} className="mt-9">
            <h2 className="mb-3 text-2xl">{heading}</h2>
            <ul className="grid list-disc gap-2 pl-5 text-[17px]">
              {lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
        <div className="mt-9 grid gap-6 text-[17px] empty:hidden">{children}</div>
      </main>
    </div>
  )
}
