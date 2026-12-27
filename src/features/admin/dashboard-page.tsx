import { useState, type ReactNode } from 'react'
import { Link, Navigate } from 'react-router'
import { Choice } from '../../components/form'
import { Icon } from '../../components/icon'
import { LoadFailed } from '../../components/load-failed'
import { Loading } from '../../components/loading'
import { PageHeader } from '../../components/page-header'
import { site } from '../../config/site'
import { useIsAdmin } from '../safety/queries'
import { Alerts } from './alerts'
import type { Group, Series, Stats } from './api'
import { Chart } from './chart'
import { count, duration, percent } from './numbers'
import { useStats } from './queries'

/** For the founder. The database refuses everyone else. */
export default function DashboardPage() {
  const admin = useIsAdmin()
  if (admin.data) return <Dashboard />
  if (admin.isError) return <LoadFailed onRetry={() => void admin.refetch()} />
  return admin.data === false ? <Navigate to="/settings" replace /> : <Loading />
}

const periods = [7, 30, 90]

function Dashboard() {
  const [days, setDays] = useState(30)
  const [samples, setSamples] = useState(false)
  const stats = useStats({ days, samples })
  if (!stats.data) return stats.isError ? <LoadFailed onRetry={() => void stats.refetch()} /> : <Loading />

  return (
    <div className="min-h-dvh bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <PageHeader>
        <Link to="/settings" className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 font-bold">
          <Icon name="left" />
          Settings
        </Link>
      </PageHeader>
      <main className="mx-auto grid max-w-[1120px] grid-cols-[minmax(0,1fr)] gap-5 px-4 pb-20 sm:px-5">
        <h1 className="text-[clamp(30px,5vw,44px)]">How {site.name} is doing</h1>
        <fieldset className="flex flex-wrap items-center gap-2">
          <legend className="sr-only">What to show</legend>
          {periods.map((period) => (
            <Choice
              key={period}
              name="period"
              label={`Last ${period} days`}
              checked={days === period}
              onChange={() => setDays(period)}
            />
          ))}
          <Choice
            type="checkbox"
            label="Include sample people"
            checked={samples}
            onChange={(event) => setSamples(event.target.checked)}
          />
        </fieldset>
        {stats.isError && (
          <p role="alert" className="font-semibold text-[#b91c1c]">
            We couldn’t load the newest numbers. Check your internet connection.
          </p>
        )}
        <div
          aria-busy={stats.isPlaceholderData}
          className={`grid grid-cols-[minmax(0,1fr)] gap-5 transition-opacity ${stats.isPlaceholderData ? 'opacity-50' : ''}`}
        >
          <Numbers stats={stats.data} />
        </div>
      </main>
    </div>
  )
}

function Numbers({ stats }: { stats: Stats }) {
  const { cards, days, groups, series } = stats
  const all = groups.find((group) => group.kind === 'all')
  const line = (key: Series) => series.map((one) => ({ day: one.day, value: one[key] }))
  return (
    <>
      <Alerts alerts={stats.alerts} />
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Card label="All users" value={cards.users} note="Signed in at least once" />
        <Card
          label="New users"
          value={cards.new_users}
          note={`${count(cards.new_users_before)} in the ${days} days before`}
        />
        <Card label="Finished profiles" value={cards.profiles} note={`${count(cards.new_profiles)} in ${days} days`} />
        <Card label="Swipes today" value={cards.swipes} note={`${count(cards.swipes_before)} yesterday`} />
        <Card label="Matches today" value={cards.matches} note={`${count(cards.matches_before)} yesterday`} />
        <Card label="Messages today" value={cards.messages} note={`${count(cards.messages_before)} yesterday`} />
      </dl>
      {all ? (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="grid grid-cols-[minmax(0,1fr)] content-between gap-5">
              <Funnel group={all} days={days} />
              <Chart
                kind="line"
                title="Daily active users"
                hint="People who opened the app that day"
                points={line('daily')}
              />
            </div>
            <KeyNumbers group={all} />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <Chart
              kind="line"
              title="Weekly active users"
              hint="People who opened the app in the 7 days up to that day"
              points={line('weekly')}
            />
            <Chart kind="line" title="Profile growth" hint="All finished profiles" points={line('profiles')} />
            <Chart kind="bars" title="Matches" hint="New matches each day" points={line('matches')} />
            <Chart kind="bars" title="Messages" hint="Messages sent each day" points={line('messages')} />
          </div>
          <Groups groups={groups} />
        </>
      ) : (
        <p className="rounded-[28px] bg-white p-6">Nobody has signed in yet. The charts start with the first person.</p>
      )}
      <p className="text-soft text-[15px]">
        Days follow the clock in India. When someone deletes their account, they disappear from these numbers too.
      </p>
    </>
  )
}

function Card({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <div className="grid content-start gap-1 rounded-[24px] bg-white p-4 sm:p-5">
      <dt className="text-soft text-[15px] font-semibold">{label}</dt>
      <dd className="text-[32px] leading-none font-extrabold">{count(value)}</dd>
      <dd className="text-soft text-[13.5px]">{note}</dd>
    </div>
  )
}

function Panel({ title, hint, children }: { title: string; hint: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="min-w-0 rounded-[28px] bg-white p-5 sm:p-6">
      <h2 className="text-xl">{title}</h2>
      <p className="text-soft mb-5 text-[14.5px]">{hint}</p>
      {children}
    </section>
  )
}

function Funnel({ group, days }: { group: Group; days: number }) {
  const steps = [
    ['Joined', group.joined],
    ['Finished their profile', group.finished],
    ['Swiped', group.swiped],
    ['Got a match', group.matched],
    ['Started to chat', group.chatted],
  ] as const
  return (
    <Panel title="From joining to chatting" hint={`How far the people who joined in the last ${days} days have come`}>
      <ol className="grid gap-4">
        {steps.map(([label, value]) => (
          <li key={label}>
            <p className="mb-1.5 flex justify-between gap-3">
              <span>{label}</span>
              <span>
                <b>{count(value)}</b>
                <span className="text-soft inline-block w-14 text-right">{percent(value, group.joined)}</span>
              </span>
            </p>
            <span className="block h-3 rounded-r-[4px] bg-[#fdeee5]">
              <span
                className="bg-brand block h-full rounded-r-[4px]"
                style={{ width: `${group.joined ? (value / group.joined) * 100 : 0}%` }}
              />
            </span>
          </li>
        ))}
      </ol>
    </Panel>
  )
}

const share = (part: number, whole: number, of: string): [string, string] => [
  percent(part, whole),
  whole ? `${count(part)} of ${count(whole)} ${of}` : 'Nobody to count yet',
]

function KeyNumbers({ group: g }: { group: Group }) {
  const rows: [label: string, value: string, meaning: string][] = [
    ['Finished profiles', ...share(g.finished, g.joined, 'who joined')],
    ['Swipe activation', ...share(g.new_profiles_swiped, g.new_profiles, 'new profiles swiped')],
    ['Match rate', ...share(g.senders_matched, g.senders, 'who sent a key got a match')],
    ['Chat rate', ...share(g.matches_chatted, g.matches, 'matches have a message')],
    ['Back after 1 day', ...share(g.d1_back, g.d1_joined, 'came back the next day')],
    ['Back after 7 days', ...share(g.d7_back, g.d7_joined, 'came back on day 7')],
    ['Back after 30 days', ...share(g.d30_back, g.d30_joined, 'came back on day 30')],
    [
      'Messages in a chat',
      g.matches_chatted ? (g.messages / g.matches_chatted).toFixed(1) : '–',
      'Average, in new matches with a message',
    ],
    ['Time to first match', duration(g.hours_to_match), 'Median, after finishing the profile'],
    ['Time to first chat', duration(g.hours_to_chat), 'Median, after finishing the profile'],
  ]
  return (
    <Panel title="Key numbers" hint="With the people or matches behind each one">
      <dl className="grid divide-y divide-[#f3e4dc]">
        {rows.map(([label, value, meaning]) => (
          <div key={label} className="flex items-center justify-between gap-4 py-2 first:pt-0">
            <dt className="min-w-0">
              <span className="block font-bold">{label}</span>
              <span className="text-soft block text-[14px] leading-snug">{meaning}</span>
            </dt>
            <dd className="text-lg font-extrabold whitespace-nowrap">{value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  )
}

const groupNames: Record<string, string> = { student: 'Students', professional: 'Professionals' }

function Groups({ groups }: { groups: Group[] }) {
  const cell = (part: number, whole: number) => (
    <td className="px-3 py-3 text-right whitespace-nowrap">
      <b>{percent(part, whole)}</b>
      <span className="text-soft block text-[13px]">
        {count(part)} of {count(whole)}
      </span>
    </td>
  )
  return (
    <Panel title="Groups of people" hint="The same rates for students, professionals and each city">
      <div tabIndex={0} role="region" aria-label="Groups of people, table" className="overflow-x-auto">
        <table className="w-full min-w-[640px] tabular-nums">
          <thead className="text-soft text-[14.5px]">
            <tr className="border-b border-[#f3e4dc]">
              {['Group', 'New users', 'Match rate', 'Chat rate', 'Back day 1', 'Day 7', 'Day 30'].map((name, index) => (
                <th
                  key={name}
                  scope="col"
                  className={`px-3 py-2 font-semibold ${index ? 'text-right' : 'pl-0 text-left'}`}
                >
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={`${g.kind} ${g.name}`} className="border-b border-[#f3e4dc] last:border-0">
                <th scope="row" className="py-3 pr-3 text-left font-bold">
                  {groupNames[g.name] ?? g.name}
                </th>
                <td className="px-3 text-right font-bold">{count(g.joined)}</td>
                {cell(g.senders_matched, g.senders)}
                {cell(g.matches_chatted, g.matches)}
                {cell(g.d1_back, g.d1_joined)}
                {cell(g.d7_back, g.d7_joined)}
                {cell(g.d30_back, g.d30_joined)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}
