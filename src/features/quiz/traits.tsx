import { motion } from 'framer-motion'
import { bouncy } from '../../lib/motion'
import { chipsOf, title, traits, type Answers } from './questions'

/** Someone's own quiz result: a few words, three lines and their answers. */
export function QuizResult({ answers }: { answers: Answers }) {
  return (
    <div className="grid gap-6">
      <p className="text-[22px] leading-snug font-extrabold">{title(answers)}</p>
      <ul className="grid gap-5">
        {traits(answers).map(({ name, ends, value }, index) => (
          <li key={name}>
            <p className="mb-3 font-bold">{name}</p>
            <div className="relative mx-3 h-2.5 rounded-full bg-[linear-gradient(90deg,#fddccb,#fb9a63)]">
              <motion.span
                className="bg-brand absolute top-1/2 -mt-3 -ml-3 size-6 rounded-full border-4 border-white shadow-[0_6px_14px_-4px_rgba(254,92,6,.8)]"
                initial={{ left: '50%' }}
                animate={{ left: `${value * 100}%` }}
                transition={{ ...bouncy, delay: 0.2 + index * 0.1 }}
              />
            </div>
            <p className="text-soft mt-2.5 flex justify-between text-[15px]">
              {ends.map((end) => (
                <span key={end}>{end}</span>
              ))}
            </p>
          </li>
        ))}
      </ul>
      <QuizChips answers={answers} />
    </div>
  )
}

export function QuizChips({ answers }: { answers: Answers }) {
  return (
    <ul aria-label="Your answers" className="flex flex-wrap gap-2">
      {chipsOf(answers).map((text) => (
        <li key={text} className="bg-cream rounded-[13px] px-3.5 py-2 text-[15px] font-semibold">
          {text}
        </li>
      ))}
    </ul>
  )
}
