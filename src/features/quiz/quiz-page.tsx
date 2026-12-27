import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { track } from '../../analytics/analytics'
import { buttonStyles } from '../../components/button-styles'
import { Failed } from '../../components/failed'
import { Icon } from '../../components/icon'
import { LoadFailed } from '../../components/load-failed'
import { Loading } from '../../components/loading'
import { PageHeader } from '../../components/page-header'
import { soft } from '../../lib/motion'
import { KeyProgress } from '../profile/key-progress'
import { useMyProfile } from '../profile/queries'
import { useQuiz, useSaveQuiz } from './queries'
import { names, questions, type Answers } from './questions'
import { QuizResult } from './traits'

export default function QuizPage() {
  const profile = useMyProfile()
  const quiz = useQuiz()
  const [isTaking, setIsTaking] = useState(false)
  if (profile.isError || quiz.isError) {
    return <LoadFailed onRetry={() => void Promise.all([profile.refetch(), quiz.refetch()])} />
  }
  if (!profile.data || quiz.data === undefined) return <Loading />
  if (!profile.data.profile?.completed_at) return <Navigate to="/welcome" replace />
  return (
    <div className="min-h-dvh bg-[linear-gradient(140deg,#fff9f8,#fff3ee_45%,#fee6d9)]">
      <PageHeader>
        <Link to="/profile" className="flex items-center gap-2 rounded-xl px-3.5 py-2.5 font-bold">
          <Icon name="left" />
          Profile
        </Link>
      </PageHeader>
      <main className="mx-auto max-w-[640px] px-4 pb-16 sm:px-5">
        {quiz.data && !isTaking ? (
          <Result answers={quiz.data} onAgain={() => setIsTaking(true)} />
        ) : (
          <Questions earlier={quiz.data} onDone={() => setIsTaking(false)} />
        )}
      </main>
    </div>
  )
}

function Questions({ earlier, onDone }: { earlier: Answers | null; onDone: () => void }) {
  const [answers, setAnswers] = useState<Partial<Answers>>(earlier ?? {})
  const [[index, direction], setPlace] = useState<[number, 1 | -1]>([0, 1])
  const heading = useRef<HTMLHeadingElement>(null)
  const save = useSaveQuiz(onDone)
  const name = names[index]!
  const { question, options, short } = questions[name]

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [index])

  const answer = (value: string) => {
    if (index === 0 && !earlier) track('quiz_started')
    const next = { ...answers, [name]: value }
    setAnswers(next)
    if (index < names.length - 1) setPlace([index + 1, 1])
    else save.mutate(next as Answers)
  }

  return (
    <div className="grid gap-7">
      <div className="px-1">
        <KeyProgress step={index + 1} total={names.length} label={short} unit="Question" name="Roommate quiz" />
      </div>
      <div className="overflow-clip rounded-[34px] bg-white shadow-[0_26px_44px_-26px_rgba(120,60,30,.4)]">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.section
            key={name}
            aria-labelledby="question"
            custom={direction}
            variants={{
              enter: (way: number) => ({ opacity: 0, x: way * 60 }),
              here: { opacity: 1, x: 0, transition: { ...soft, stiffness: 170, damping: 22 } },
              leave: (way: number) => ({ opacity: 0, x: way * -60, transition: { duration: 0.16 } }),
            }}
            initial="enter"
            animate="here"
            exit="leave"
            // Tell people who use a screen reader that the question changed.
            onAnimationStart={(step) => {
              if (step === 'here') heading.current?.focus({ preventScroll: true })
            }}
            className="grid gap-6 p-6 sm:p-9"
          >
            <h1 id="question" ref={heading} tabIndex={-1} className="text-[clamp(28px,5vw,40px)] outline-none">
              {question}
            </h1>
            <ul className="grid gap-3">
              {Object.entries(options).map(([value, text]) => (
                <li key={value}>
                  <button
                    type="button"
                    disabled={save.isPending}
                    aria-pressed={answers[name] === value}
                    onClick={() => answer(value)}
                    className="btn aria-pressed:border-brand aria-pressed:bg-cream flex min-h-16 w-full cursor-pointer items-center justify-between gap-3 rounded-[22px] border-[1.5px] border-[#ecd8cc] bg-white px-5 text-left text-lg font-bold"
                  >
                    {text}
                    {answers[name] === value && <Icon name="check" className="text-brand size-6" />}
                  </button>
                </li>
              ))}
            </ul>
            {save.isPending && <p role="status">Saving…</p>}
            <Failed when={save.isError} />
          </motion.section>
        </AnimatePresence>
      </div>
      <div className="flex min-h-12 items-center justify-between gap-3">
        {index > 0 ? (
          <button
            type="button"
            onClick={() => setPlace([index - 1, -1])}
            className="flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 font-bold"
          >
            <Icon name="left" />
            Back
          </button>
        ) : (
          <span />
        )}
        {earlier && (
          <button type="button" onClick={onDone} className="cursor-pointer rounded-xl px-3 py-2.5 font-bold underline">
            Keep my old answers
          </button>
        )}
      </div>
      {index === 0 && (
        <p className="text-soft text-center text-[15px]">
          Smoking, drinking, cleanliness, guests and budget are already in your profile, so we don’t ask again. People
          who can see your profile see your answers once they’ve taken the quiz too.
        </p>
      )}
    </div>
  )
}

function Result({ answers, onAgain }: { answers: Answers; onAgain: () => void }) {
  const [isRemoving, setIsRemoving] = useState(false)
  const remove = useSaveQuiz(() => {})
  return (
    <motion.section
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={soft}
      aria-labelledby="result"
      className="grid gap-7 rounded-[34px] bg-white p-6 shadow-[0_26px_44px_-26px_rgba(120,60,30,.4)] sm:p-9"
    >
      <h1 id="result" className="text-[clamp(28px,5vw,40px)]">
        This is how you live
      </h1>
      <QuizResult answers={answers} />
      <p className="bg-cream rounded-2xl px-4 py-3 text-[15px] font-semibold">
        Your answers now count in the match with everyone who took the quiz too.
      </p>
      <div className="flex flex-wrap gap-3">
        <Link to="/discover" className={buttonStyles()}>
          See who fits <Icon name="right" />
        </Link>
        <button type="button" onClick={onAgain} className={buttonStyles({ tone: 'plain' })}>
          Change answers
        </button>
      </div>
      <div className="grid justify-items-start gap-2 text-[15px]">
        {isRemoving ? (
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
            Remove your answers? Matches then go by your profile only.
            <button
              type="button"
              disabled={remove.isPending}
              onClick={() => remove.mutate(null)}
              className="cursor-pointer py-2 font-bold underline"
            >
              Yes, remove them
            </button>
            <button
              type="button"
              onClick={() => setIsRemoving(false)}
              className="cursor-pointer py-2 font-bold underline"
            >
              Keep them
            </button>
          </p>
        ) : (
          <button type="button" onClick={() => setIsRemoving(true)} className="cursor-pointer py-2 font-bold underline">
            Remove my answers
          </button>
        )}
        <Failed when={remove.isError} />
      </div>
    </motion.section>
  )
}
