import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { Link, Navigate } from 'react-router'
import { AppHeader, TabBar } from '../../components/app-nav'
import { Icon } from '../../components/icon'
import { LoadFailed } from '../../components/load-failed'
import { Loading } from '../../components/loading'
import { site } from '../../config/site'
import { ageOn, showDate, todayInIndia } from '../../lib/dates'
import { rise } from '../../lib/motion'
import { SignOutButton } from '../auth/sign-out-button'
import { useUser } from '../auth/session'
import { FoundBlock } from '../matches/found-block'
import { QuizBlock } from '../quiz/quiz-block'
import {
  flatStatuses,
  genders,
  habitChip,
  habitNames,
  label,
  openTo,
  sections,
  showBudget,
  type SectionId,
} from './options'
import { ProfileCard } from './profile-card'
import { useAreas, useMyProfile } from './queries'

function Block({ id, children }: { id: SectionId; children: ReactNode }) {
  const { icon, short } = sections.find((section) => section.id === id)!
  return (
    <motion.section {...rise()} aria-labelledby={`${id}-title`} className="rounded-[28px] bg-white p-6 sm:p-7">
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2 id={`${id}-title`} className="flex items-center gap-3 text-xl">
          <Icon name={icon} className="text-brand size-6" />
          {short}
        </h2>
        <Link
          to={`/profile/edit/${id}`}
          aria-label={`Edit ${short.toLowerCase()}`}
          className="text-brand-deep rounded-xl px-3 py-2 font-bold underline"
        >
          Edit
        </Link>
      </div>
      {children}
    </motion.section>
  )
}

const Chips = ({ items }: { items: string[] }) => (
  <ul className="flex flex-wrap gap-2">
    {items.map((item) => (
      <li key={item} className="bg-cream rounded-[13px] px-3.5 py-2 text-[15px] font-semibold">
        {item}
      </li>
    ))}
  </ul>
)

const Facts = ({ items }: { items: [string, string][] }) => (
  <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
    {items.map(([name, value]) => (
      <div key={name}>
        <dt className="text-soft text-[15px]">{name}</dt>
        <dd className="font-bold break-words">{value}</dd>
      </div>
    ))}
  </dl>
)

export default function ProfilePage() {
  const { email } = useUser()
  const { data, isError, refetch } = useMyProfile()
  const areas = useAreas().data ?? []

  if (!data) return isError ? <LoadFailed onRetry={() => void refetch()} /> : <Loading />
  const { profile, details, lifestyle, preferences } = data
  if (!profile?.completed_at || !details || !lifestyle || !preferences) return <Navigate to="/welcome" replace />

  const work: [string, string][] =
    profile.occupation === 'student'
      ? [['Student at', profile.college ?? '']]
      : [
          ['Works as', profile.job_title ?? ''],
          ...(profile.company ? [['Company', profile.company] as [string, string]] : []),
        ]

  return (
    <div className="min-h-dvh bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <AppHeader>
        <Link
          to="/settings"
          aria-label="Settings"
          className="btn grid size-12 flex-none place-items-center rounded-2xl bg-white"
        >
          <Icon name="settings" />
        </Link>
        <SignOutButton />
      </AppHeader>
      <main className="mx-auto grid max-w-[1120px] gap-10 px-4 pt-3 pb-28 sm:px-5 md:pb-16 lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className="grid content-start justify-items-center gap-7 lg:sticky lg:top-8 lg:self-start">
          <motion.div initial={{ y: 40, opacity: 0, rotate: -5 }} animate={{ y: 0, opacity: 1, rotate: 0 }}>
            <ProfileCard data={data} />
          </motion.div>
          <p className="text-soft max-w-[22em] text-center text-[15px]">
            This is your card. Only signed-in people who could be a fit for you see it.
          </p>
        </div>
        <div className="grid min-w-0 content-start gap-4">
          <h1 className="mb-1 text-[clamp(30px,5vw,44px)]">Hi, {profile.first_name}</h1>
          <FoundBlock />
          <QuizBlock />
          <Block id="photo">
            {profile.bio ? (
              <p className="break-words whitespace-pre-line">{profile.bio}</p>
            ) : (
              <p className="text-soft">Nothing about you yet. A line or two helps people say yes.</p>
            )}
            {!profile.photo_path && <p className="text-soft mt-2">You haven’t added a photo.</p>}
          </Block>
          <Block id="search">
            <Facts
              items={[
                ['Flat', label(flatStatuses, preferences.flat_status)],
                ['Monthly rent', showBudget(preferences.budget_min, preferences.budget_max)],
                [
                  `Where in ${preferences.city}`,
                  areas
                    .filter((area) => preferences.area_ids.includes(area.id))
                    .map((area) => area.name)
                    .join(', '),
                ],
                ['Moving', showDate(preferences.move_in)],
                ['Comfortable living with', preferences.open_to.map((value) => label(openTo, value)).join(', ')],
              ]}
            />
          </Block>
          <Block id="lifestyle">
            <Chips
              items={[...habitNames.map((name) => label(habitChip[name], lifestyle[name])), ...lifestyle.languages]}
            />
          </Block>
          <Block id="work">
            <Facts items={work} />
          </Block>
          <Block id="basics">
            <Facts
              items={[
                ['Name', [profile.first_name, details.last_name].filter(Boolean).join(' ')],
                [
                  'Date of birth',
                  `${showDate(details.date_of_birth)} (${ageOn(todayInIndia(), details.date_of_birth)})`,
                ],
                ['Gender', label(genders, profile.gender)],
                ['Email', email],
              ]}
            />
            <p className="text-soft mt-4 flex items-start gap-2 text-[15px]">
              <Icon name="lock" className="size-5" />
              Your last name, date of birth and email are never shown to other people on {site.name}.
            </p>
          </Block>
          <Link to="/privacy" className="text-soft mt-2 text-[15px] underline">
            How we use your information
          </Link>
        </div>
      </main>
      <TabBar />
    </div>
  )
}
