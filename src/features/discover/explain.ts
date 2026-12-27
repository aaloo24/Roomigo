import { site } from '../../config/site'
import type { Area, MyProfile } from '../profile/api'
import { compareAnswers, type Answers } from '../quiz/questions'
import type { Details } from './api'

export type Mine = {
  occupation: string | null
  preferences: NonNullable<MyProfile['preferences']>
  lifestyle: NonNullable<MyProfile['lifestyle']>
}

/** Student or job title, with the college or company if there is one. */
export const workLine = (person: Pick<Details, 'occupation' | 'college' | 'company' | 'job_title'>) => {
  const where = person.occupation === 'student' ? person.college : person.company
  const what = person.occupation === 'student' ? 'Student' : person.job_title
  return where ? `${what}, ${where}` : `${what} | ${site.launchCity}`
}

/** The area to show for someone: one you both want if there is one. */
export function bestArea(person: Details, mine: Mine, areas: Area[]) {
  const id = person.area_ids.find((area) => mine.preferences.area_ids.includes(area)) ?? person.area_ids[0]
  return areas.find((area) => area.id === id)?.name
}

const opposite: Record<'sleep' | 'cleanliness' | 'guests' | 'smoking' | 'drinking', [string, string, string]> = {
  sleep: ['early', 'late', 'One of you sleeps early, the other late'],
  cleanliness: ['spotless', 'relaxed', 'You differ on how clean a home should be'],
  guests: ['rarely', 'often', 'One of you often has guests, the other rarely'],
  smoking: ['no', 'yes', 'One of you smokes'],
  drinking: ['no', 'yes', 'One of you drinks'],
}

/** Plain sentences behind the score. They only use the numbers the database sent and answers both people gave. */
export function explain(person: Details, mine: Mine, areas: Area[], myQuiz?: Answers | null) {
  const good: string[] = []
  const talk: string[] = []
  const { preferences, lifestyle } = mine
  const quiz = myQuiz && person.quiz ? compareAnswers(myQuiz, person.quiz) : undefined

  if (person.lifestyle_score >= 80) good.push('Similar habits at home')
  for (const [name, [low, high, text]] of Object.entries(opposite) as [
    keyof typeof opposite,
    [string, string, string],
  ][]) {
    // The quiz asks for the hours, which says more than "early" or "late".
    if (name === 'sleep' && quiz) continue
    const answers = [person[name], lifestyle[name]]
    if (answers.includes(low) && answers.includes(high)) talk.push(text)
  }

  if (person.food_score === 100) good.push('Same food habits')
  else talk.push(person.food_score > 0 ? 'Slightly different food habits' : 'Different food habits')

  if (person.budget_score > 0) {
    const shared =
      Math.min(person.budget_max, preferences.budget_max) - Math.max(person.budget_min, preferences.budget_min)
    good.push(shared > 0 ? `Budgets overlap by ₹${shared.toLocaleString('en-IN')}` : 'Budgets fit together')
  } else {
    talk.push('Budgets don’t overlap')
  }

  if (person.location_score === 100) {
    const area = bestArea(person, mine, areas)
    good.push(area ? `Both chose ${area}` : 'Same area')
  } else if (person.location_score >= 70) good.push('Nearby areas')
  else talk.push(`Different parts of ${site.launchCity}`)

  if (person.occupation === mine.occupation) {
    good.push(person.occupation === 'student' ? 'Both students' : 'Both working')
  }
  return { good: [...good, ...(quiz?.good ?? [])], talk: [...talk, ...(quiz?.talk ?? [])] }
}
