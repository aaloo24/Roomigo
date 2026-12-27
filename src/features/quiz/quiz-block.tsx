import { motion } from 'framer-motion'
import { Link } from 'react-router'
import { buttonStyles } from '../../components/button-styles'
import { Icon } from '../../components/icon'
import { rise } from '../../lib/motion'
import { useQuiz } from './queries'
import { title } from './questions'
import { QuizChips } from './traits'

/** The quiz on the profile page: an invitation, or the result. */
export function QuizBlock() {
  const quiz = useQuiz().data
  if (quiz === undefined) return null
  return (
    <motion.section {...rise()} aria-labelledby="quiz-title" className="rounded-[28px] bg-white p-6 sm:p-7">
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2 id="quiz-title" className="flex items-center gap-3 text-xl">
          <Icon name="sparkle" className="text-brand size-6" />
          Roommate quiz
        </h2>
        {quiz && (
          <Link to="/quiz" className="text-brand-deep rounded-xl px-3 py-2 font-bold underline">
            See more
          </Link>
        )}
      </div>
      {quiz ? (
        <>
          <p className="mb-3 font-bold">{title(quiz)}</p>
          <QuizChips answers={quiz} />
        </>
      ) : (
        <>
          <p className="text-soft mb-4">
            Nine quick questions about mornings, noise, meals and bills. Your matches get more exact.
          </p>
          <Link to="/quiz" className={buttonStyles({ className: 'min-h-12 rounded-2xl px-5' })}>
            Take the quiz
          </Link>
        </>
      )}
    </motion.section>
  )
}
