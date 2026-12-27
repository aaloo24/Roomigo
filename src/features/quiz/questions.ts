import type { Database } from '../../lib/database.types'

type Row = Database['public']['Tables']['quiz_answers']['Row']
export type Name = Exclude<keyof Row, 'id' | 'updated_at'>
export type Answers = Record<Name, string>

// The values must match the checks in supabase/migrations, in this order: the score counts how many steps lie between two.
export const questions = {
  wake: {
    short: 'Mornings',
    question: 'When do you get up on a normal day?',
    options: { early: 'Before 7', middle: 'Between 7 and 9', late: 'After 9' },
    chip: { early: 'Up before 7', middle: 'Up by 9', late: 'Sleeps in' },
  },
  bed: {
    short: 'Nights',
    question: 'When is it lights out?',
    options: { early: 'Before 11 pm', middle: '11 pm to 1 am', late: 'After 1 am' },
    chip: { early: 'In bed by 11', middle: 'In bed by 1', late: 'Up past 1 am' },
  },
  home_days: {
    short: 'Weekdays',
    question: 'How often do you work or study at home?',
    options: { never: 'Hardly ever', some: 'Some days', most: 'Most days' },
    chip: { never: 'Out on weekdays', some: 'Home some weekdays', most: 'Home most weekdays' },
  },
  noise: {
    short: 'Noise',
    question: 'How lively can home be?',
    options: { quiet: 'Quiet, please', some: 'A bit of life is nice', lively: 'The livelier the better' },
    chip: { quiet: 'Likes it quiet', some: 'Fine with some noise', lively: 'Likes a lively home' },
  },
  music: {
    short: 'Music',
    question: 'How do you play your music?',
    options: { headphones: 'On headphones', low: 'On a speaker, turned low', loud: 'Out loud' },
    chip: { headphones: 'Music on headphones', low: 'Music turned low', loud: 'Music out loud' },
  },
  cooking: {
    short: 'Meals',
    question: 'What about cooking and eating?',
    options: { together: 'Together, most days', sometimes: 'Together now and then', own: 'Everyone for themselves' },
    chip: { together: 'Cooks together', sometimes: 'Shares a meal at times', own: 'Cooks for themselves' },
  },
  weekends: {
    short: 'Weekends',
    question: 'What does a good weekend look like?',
    options: { home: 'At home', mix: 'A bit of both', out: 'Out and about' },
    chip: { home: 'Weekends at home', mix: 'Mixed weekends', out: 'Out on weekends' },
  },
  pets: {
    short: 'Pets',
    question: 'Pets in the flat?',
    options: { have: 'I have one or want one', fine: 'Fine with me', no: 'Rather not' },
    chip: { have: 'Has or wants a pet', fine: 'Fine with pets', no: 'No pets' },
  },
  bills: {
    short: 'Bills',
    question: 'How should bills and groceries work?',
    options: { equal: 'Split everything equally', usage: 'Pay for what you use', own: 'Everyone buys their own' },
    chip: { equal: 'Splits equally', usage: 'Pays by use', own: 'Buys their own' },
  },
} as const satisfies Record<
  Name,
  { short: string; question: string; options: Record<string, string>; chip: Record<string, string> }
>
export const names = Object.keys(questions) as Name[]

/** 0 for the first option, 1 for the last one. */
const step = (name: Name, value: string) => Object.keys(questions[name].options).indexOf(value) / 2

/** Three lines from one end to the other, from 0 to 1. */
export const traits = (answers: Answers) => [
  {
    name: 'Your day',
    ends: ['Starts early', 'Ends late'],
    value: (step('wake', answers.wake) + step('bed', answers.bed)) / 2,
  },
  {
    name: 'Your home',
    ends: ['Quiet', 'Lively'],
    value: (step('noise', answers.noise) + step('music', answers.music)) / 2,
  },
  {
    name: 'Living together',
    ends: ['Own space', 'Lots together'],
    value: (2 - step('cooking', answers.cooking) - step('bills', answers.bills)) / 2,
  },
]

/** A few words for how someone lives, only from their own answers. */
export function title(answers: Answers) {
  const [day, home, sharing] = traits(answers).map(({ value }) => (value < 0.4 ? 0 : value > 0.6 ? 2 : 1))
  return [
    ['Early bird', 'Steady days', 'Night owl'][day!],
    ['quiet home', 'easy-going home', 'lively home'][home!],
    ['own space', 'a bit of both', 'happy to share'][sharing!],
  ].join(', ')
}

/** What two people's answers mean for living together. "talk" is for differences that need a word before moving in. */
export function compareAnswers(mine: Answers, theirs: Answers) {
  const good: string[] = []
  const talk: string[] = []
  const same = (name: Name, value?: string) => mine[name] === theirs[name] && (!value || mine[name] === value)
  const opposite = (name: Name) => Math.abs(step(name, mine[name]) - step(name, theirs[name])) === 1

  if (same('wake') && same('bed')) good.push('You get up and go to bed at the same time')
  else if (opposite('bed')) talk.push('One of you is asleep long before the other')
  else if (opposite('wake')) talk.push('One of you is up long before the other')
  if (same('home_days', 'most')) good.push('You’re both home on most weekdays')

  if (opposite('noise')) talk.push('One of you wants a quiet home, the other a lively one')
  else if (same('noise', 'quiet')) good.push('You both like it quiet')
  else if (same('noise', 'lively')) good.push('You both like a lively home')
  if (opposite('music')) talk.push('One of you plays music out loud, the other uses headphones')

  if (same('cooking', 'together')) good.push('You both like to cook and eat together')
  else if (opposite('cooking')) talk.push('One of you likes to eat together, the other alone')
  if (same('weekends')) good.push('Your weekends look alike')

  const pets = [mine.pets, theirs.pets]
  if (pets.includes('have')) {
    if (pets.includes('no')) talk.push('One of you has or wants a pet, the other would rather not')
    else good.push('Pets are fine with both of you')
  }
  if (same('bills')) good.push('You’d share the bills the same way')
  else talk.push('You’d share the bills differently')
  return { good, talk }
}

export const chipsOf = (answers: Answers) =>
  names.map((name) => (questions[name].chip as Record<string, string>)[answers[name]] ?? answers[name])
