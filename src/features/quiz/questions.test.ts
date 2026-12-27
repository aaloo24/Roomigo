import { expect, test } from 'vitest'
import { compareAnswers, names, questions, title, traits, type Answers } from './questions'

const quiet: Answers = {
  wake: 'early',
  bed: 'early',
  home_days: 'most',
  noise: 'quiet',
  music: 'headphones',
  cooking: 'own',
  weekends: 'home',
  pets: 'no',
  bills: 'own',
}
const lively: Answers = {
  wake: 'late',
  bed: 'late',
  home_days: 'never',
  noise: 'lively',
  music: 'loud',
  cooking: 'together',
  weekends: 'out',
  pets: 'have',
  bills: 'equal',
}

test('every question has three answers, each with a chip', () => {
  for (const name of names) {
    expect(Object.keys(questions[name].options)).toHaveLength(3)
    expect(Object.keys(questions[name].chip)).toEqual(Object.keys(questions[name].options))
  }
})

test('sums someone up', () => {
  expect(title(quiet)).toBe('Early bird, quiet home, own space')
  expect(title(lively)).toBe('Night owl, lively home, happy to share')
  expect(traits(quiet).map(({ value }) => value)).toEqual([0, 0, 0])
  expect(traits(lively).map(({ value }) => value)).toEqual([1, 1, 1])
})

test('says what fits and what doesn’t', () => {
  expect(compareAnswers(quiet, quiet)).toEqual({
    good: [
      'You get up and go to bed at the same time',
      'You’re both home on most weekdays',
      'You both like it quiet',
      'Your weekends look alike',
      'You’d share the bills the same way',
    ],
    talk: [],
  })
  const { good, talk } = compareAnswers(quiet, lively)
  expect(good).toEqual([])
  expect(talk).toHaveLength(6)
  expect(compareAnswers(lively, quiet)).toEqual({ good, talk })
})
