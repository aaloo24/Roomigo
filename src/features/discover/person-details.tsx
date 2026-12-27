import { motion } from 'framer-motion'
import { useId } from 'react'
import { Link } from 'react-router'
import { Icon, type IconName } from '../../components/icon'
import { showDate, todayInIndia } from '../../lib/dates'
import { soft } from '../../lib/motion'
import type { Area } from '../profile/api'
import { habitChip, habitNames, label, showBudget } from '../profile/options'
import type { Details } from './api'
import { useQuiz } from '../quiz/queries'
import { chipsOf } from '../quiz/questions'
import { VerifiedLine } from '../profile/verified'
import { explain, type Mine } from './explain'

const flats = { have: 'Has a flat', need: 'Needs a flat', either: 'Has no preference' }

function Ring({ score }: { score: number }) {
  const gradient = useId()
  return (
    <div className="relative mx-auto size-40">
      <svg viewBox="0 0 160 160" aria-hidden="true" className="size-full">
        <linearGradient
          id={gradient}
          gradientUnits="userSpaceOnUse"
          x1="14"
          y1="80"
          x2="146"
          y2="80"
          gradientTransform="rotate(-135 80 80)"
        >
          <stop stopColor="#22b83a" />
          <stop offset=".5" stopColor="#ffd257" />
          <stop offset="1" stopColor="#fb7413" />
        </linearGradient>
        <g fill="none" strokeWidth="13" strokeLinecap="round" transform="rotate(135 80 80)">
          <path stroke="#ece7e6" d="M146 80A66 66 0 1 1 80 14" />
          <motion.path
            stroke={`url(#${gradient})`}
            d="M146 80A66 66 0 1 1 80 14"
            // The long gap keeps the next dash, and its round end, off the path.
            initial={{ pathLength: 0, pathSpacing: 2 }}
            animate={{ pathLength: score / 100, pathSpacing: 2 }}
            transition={{ ...soft, delay: 0.1 }}
          />
        </g>
      </svg>
      <p className="absolute inset-0 grid place-content-center text-center">
        <b className="text-[34px] leading-none font-extrabold tracking-[-.03em]">{score}%</b>
        <span className="text-soft text-sm font-semibold">match</span>
      </p>
    </div>
  )
}

type Props = {
  person: Details
  mine: Mine
  areas: Area[]
  /** Beside a room, which has its own rent, area and date. */
  withoutSearch?: boolean
}

/** Why the score is what it is, and everything else the person shares. */
export function PersonDetails({ person, mine, areas, withoutSearch }: Props) {
  const quiz = useQuiz().data
  const { good, talk } = explain(person, mine, areas, quiz)
  const factors: [IconName, string, number][] = [
    ['bed', 'Lifestyle', person.lifestyle_score],
    ['clock', 'Daily rhythm', person.schedule_score],
    ['sparkle', 'Cleanliness', person.cleanliness_score],
    ['food', 'Food', person.food_score],
    ['wallet', 'Budget', person.budget_score],
    ['pin', 'Location', person.location_score],
    ['bag', 'Study or work', person.occupation_score],
  ]
  const facts: [string, string][] = [
    ['Flat', label(flats, person.flat_status)],
    ['Monthly rent', showBudget(person.budget_min, person.budget_max)],
    [
      person.flat_status === 'have' ? 'Where' : 'Looking in',
      areas
        .filter((area) => person.area_ids.includes(area.id))
        .map((area) => area.name)
        .join(', '),
    ],
    ['Moving', person.move_in <= todayInIndia() ? 'As soon as possible' : showDate(person.move_in)],
  ]

  return (
    <div className="grid gap-6">
      <Ring score={person.score} />
      <VerifiedLine person={person} />
      <ul className="grid gap-3.5">
        {factors.map(([icon, name, value], index) => (
          <li key={name} className="grid grid-cols-[24px_1fr_88px_46px] items-center gap-3 text-[15px] font-semibold">
            <Icon name={icon} className="size-[22px] text-[#5a2411]" />
            <span>{name}</span>
            <span className="h-[7px] overflow-hidden rounded-full bg-[#ece7e6]">
              <motion.span
                className="block h-full origin-left rounded-full bg-[#2bb646]"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: value / 100 }}
                transition={{ ...soft, delay: 0.15 + index * 0.06 }}
              />
            </span>
            <b className="text-right">{value}%</b>
          </li>
        ))}
      </ul>
      {quiz === null && (
        <div className="bg-cream grid justify-items-start gap-3 rounded-[22px] p-5">
          <p className="text-[15px]">
            {person.has_quiz
              ? `${person.first_name} took the roommate quiz. Take it too, and you see how your days, noise, meals and bills fit together.`
              : 'Take the roommate quiz, nine quick questions. Your match with everyone who took it gets more exact.'}
          </p>
          <Link to="/quiz" className="text-brand-deep font-bold underline">
            Take the quiz
          </Link>
        </div>
      )}
      {quiz && !person.has_quiz && (
        <p className="text-soft text-center text-[15px]">
          {person.first_name} hasn’t taken the roommate quiz yet, so this goes by both your profiles.
        </p>
      )}
      <div className="grid gap-4 rounded-[22px] bg-[#feeace] p-5">
        {good.length > 0 && (
          <div>
            <h3 className="mb-1.5 text-[17px]">What fits</h3>
            <ul className="grid gap-1 text-[15px]">
              {good.map((line) => (
                <li key={line} className="flex gap-2">
                  <Icon name="check" className="text-good-ink mt-1 size-4" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        )}
        {talk.length > 0 && (
          <div>
            <h3 className="mb-1.5 text-[17px]">Worth talking about</h3>
            <ul className="grid gap-1 text-[15px]">
              {talk.map((line) => (
                <li key={line} className="flex gap-2">
                  <Icon name="chat" className="mt-1 size-4" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {!withoutSearch && (
        <dl className="grid grid-cols-2 gap-x-5 gap-y-3">
          {facts.map(([name, value]) => (
            <div key={name}>
              <dt className="text-soft text-[14.5px]">{name}</dt>
              <dd className="font-bold break-words">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <ul aria-label="Habits and languages" className="flex flex-wrap gap-2">
        {[
          ...habitNames.map((name) => label(habitChip[name], person[name])),
          ...(person.quiz ? chipsOf(person.quiz) : []),
          ...person.languages,
        ].map((item) => (
          <li key={item} className="rounded-[13px] bg-[#f7efec] px-3 py-1.5 text-[14.5px] font-semibold">
            {item}
          </li>
        ))}
      </ul>
      {person.bio && <p className="break-words whitespace-pre-line">{person.bio}</p>}
    </div>
  )
}
