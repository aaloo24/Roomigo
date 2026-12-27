import { useMutation, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { track, trackOnce } from '../../analytics/analytics'
import { buttonStyles } from '../../components/button-styles'
import { FieldError } from '../../components/form'
import { Icon } from '../../components/icon'
import { LoadFailed } from '../../components/load-failed'
import { Loading } from '../../components/loading'
import { PageHeader } from '../../components/page-header'
import { site } from '../../config/site'
import { bouncy, soft } from '../../lib/motion'
import { SignOutButton } from '../auth/sign-out-button'
import { useUser } from '../auth/session'
import { completeProfile, firstUnfinished, type MyProfile } from './api'
import { KeyProgress } from './key-progress'
import { sections } from './options'
import { ProfileCard } from './profile-card'
import { myProfileKey, useMyProfile } from './queries'
import { Section } from './section'

export default function WelcomePage() {
  const { data, isError, refetch } = useMyProfile()
  const [finished, setFinished] = useState(false)
  if (data && finished) return <Finished data={data} />
  if (data?.profile?.completed_at) return <Navigate to="/discover" replace />
  if (data) return <Steps data={data} onFinished={() => setFinished(true)} />
  return isError ? <LoadFailed onRetry={() => void refetch()} /> : <Loading />
}

function Steps({ data, onFinished }: { data: MyProfile; onFinished: () => void }) {
  const { userId } = useUser()
  const queryClient = useQueryClient()
  // Starts at the first step without saved answers, on any device.
  const [resumed] = useState(() => sections.findIndex((section) => section.id === firstUnfinished(data)))
  const [[index, direction], setPlace] = useState<[number, 1 | -1]>([resumed, 1])
  const section = sections[index]!
  const isLast = index === sections.length - 1
  const heading = useRef<HTMLHeadingElement>(null)
  const moved = index !== resumed
  const isNew = resumed === 0

  const finish = useMutation({
    mutationFn: completeProfile,
    onSuccess: async () => {
      track('onboarding_completed')
      onFinished()
      await queryClient.invalidateQueries({ queryKey: myProfileKey(userId) })
    },
    onError: (error) => console.error('Could not finish the profile', error),
  })

  useEffect(() => {
    if (isNew) trackOnce('start', 'onboarding_started')
  }, [isNew])

  const next = () => {
    if (isNew && index === 0) trackOnce('new', 'profile_created')
    trackOnce(section.id, 'onboarding_step_completed', { step: section.id, number: index + 1 })
    if (isLast) finish.mutate()
    else setPlace([index + 1, 1])
  }

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [index])

  return (
    <div className="min-h-dvh bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <PageHeader>
        <div className="flex items-center gap-1">
          <Link
            to="/settings"
            aria-label="Settings"
            className="btn grid size-12 flex-none place-items-center rounded-2xl bg-white"
          >
            <Icon name="settings" />
          </Link>
          <SignOutButton />
        </div>
      </PageHeader>
      <main className="mx-auto grid max-w-[1120px] gap-12 px-4 pb-16 sm:px-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="grid min-w-0 content-start gap-7">
          <div className="px-1">
            <KeyProgress step={index + 1} total={sections.length} label={section.short} />
          </div>
          <div className="overflow-clip rounded-[34px] bg-white shadow-[0_26px_44px_-26px_rgba(120,60,30,.4)]">
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.section
                key={section.id}
                aria-labelledby="step-title"
                custom={direction}
                variants={{
                  enter: (way: number) => ({ opacity: 0, x: way * 60 }),
                  here: { opacity: 1, x: 0, transition: { ...soft, stiffness: 170, damping: 22 } },
                  leave: (way: number) => ({ opacity: 0, x: way * -60, transition: { duration: 0.16 } }),
                }}
                initial="enter"
                animate="here"
                exit="leave"
                // Tell people who use a screen reader that the step changed.
                onAnimationStart={(name) => {
                  if (name === 'here' && moved) heading.current?.focus({ preventScroll: true })
                }}
                className="grid gap-7 p-6 sm:p-9"
              >
                <h1 id="step-title" ref={heading} tabIndex={-1} className="text-[clamp(28px,4.4vw,40px)] outline-none">
                  {section.title}
                </h1>
                {resumed > 0 && !moved && data.profile && (
                  <p className="text-soft -mt-4">Welcome back, {data.profile.first_name}. This is where you stopped.</p>
                )}
                <Section
                  id={section.id}
                  data={data}
                  submitLabel={isLast ? (finish.isPending ? 'Finishing…' : 'Finish my profile') : 'Continue'}
                  onBack={index > 0 ? () => setPlace([index - 1, -1]) : undefined}
                  onDone={next}
                />
                <div role="alert" className="empty:hidden">
                  <FieldError>
                    {finish.isError && 'We couldn’t finish your profile. Your answers are saved, so please try again.'}
                  </FieldError>
                </div>
              </motion.section>
            </AnimatePresence>
          </div>
          <p className="text-soft flex items-center justify-center gap-2 text-[15px]">
            <Icon name="lock" className="size-5" />
            Each step is saved when you continue. You can stop and come back later.
          </p>
        </div>
        <aside aria-label="Preview of your card" className="hidden lg:block">
          <div className="sticky top-8 grid justify-items-center gap-7 pt-16">
            <ProfileCard data={data} />
            <p className="text-soft text-center text-[15px]">Your card, as others will see it</p>
          </div>
        </aside>
      </main>
    </div>
  )
}

function Finished({ data }: { data: MyProfile }) {
  return (
    <main className="night grid min-h-dvh place-content-center justify-items-center gap-8 px-6 py-12 text-center">
      <motion.span
        className="bg-brand grid size-20 place-items-center rounded-full text-white shadow-[0_0_60px_rgba(254,92,6,.8)]"
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 90 }}
        transition={{ ...bouncy, delay: 0.1 }}
      >
        <Icon name="key" className="size-11" />
      </motion.span>
      <div>
        <h1 className="text-[clamp(34px,8vw,56px)]">You’ve got your key!</h1>
        <p className="mx-auto mt-3 max-w-[26em] text-lg text-[#f3e4dc]">
          Your profile is ready. People in {site.launchCity} who could be a good fit can now see your card.
        </p>
      </div>
      <motion.div
        className="text-ink"
        initial={{ y: 80, opacity: 0, rotate: -8 }}
        animate={{ y: 0, opacity: 1, rotate: 0 }}
        transition={{ ...bouncy, delay: 0.35 }}
      >
        <ProfileCard data={data} />
      </motion.div>
      <div className="grid justify-items-center gap-3">
        <Link to="/discover" className={buttonStyles()}>
          Meet roommates <Icon name="right" />
        </Link>
        <Link to="/profile" className="rounded-xl px-4 py-2.5 font-bold underline">
          See my profile
        </Link>
      </div>
    </main>
  )
}
