import { describe, expect, it } from 'vitest'
import type { Area } from '../profile/api'
import { countFilters, noFilters, type Person } from './api'
import { bestArea, explain, workLine, type Mine } from './explain'

const areas = [
  { id: 1, city: 'Delhi NCR', zone: 'South Delhi', name: 'Saket' },
  { id: 2, city: 'Delhi NCR', zone: 'South Delhi', name: 'Hauz Khas' },
  { id: 3, city: 'Delhi NCR', zone: 'Noida', name: 'Sector 62' },
] as Area[]

const mine = {
  occupation: 'student',
  preferences: { area_ids: [1, 3], budget_min: 10000, budget_max: 15000 },
  lifestyle: { sleep: 'early', smoking: 'no', drinking: 'no', cleanliness: 'tidy', guests: 'rarely' },
} as Mine

const person = {
  occupation: 'student',
  college: 'Hindu College',
  area_ids: [2, 3],
  budget_min: 12000,
  budget_max: 18000,
  sleep: 'early',
  smoking: 'no',
  drinking: 'no',
  cleanliness: 'tidy',
  guests: 'rarely',
  lifestyle_score: 100,
  budget_score: 60,
  location_score: 100,
  food_score: 100,
  occupation_score: 100,
} as Person

describe('explain', () => {
  it('names the real reasons for a good match', () => {
    expect(explain(person, mine, areas)).toEqual({
      good: [
        'Similar habits at home',
        'Same food habits',
        'Budgets overlap by ₹3,000',
        'Both chose Sector 62',
        'Both students',
      ],
      talk: [],
    })
  })

  it('is honest about a poor one', () => {
    const other = {
      ...person,
      occupation: 'professional',
      sleep: 'late',
      smoking: 'yes',
      lifestyle_score: 60,
      budget_score: 0,
      location_score: 30,
      food_score: 0,
    }
    expect(explain(other, mine, areas)).toEqual({
      good: [],
      talk: [
        'One of you sleeps early, the other late',
        'One of you smokes',
        'Different food habits',
        'Budgets don’t overlap',
        'Different parts of Delhi NCR',
      ],
    })
  })

  it('never says two budgets overlap by nothing', () => {
    const fixed = { ...person, budget_min: 12000, budget_max: 12000, budget_score: 100 }
    expect(explain(fixed, mine, areas).good).toContain('Budgets fit together')
  })
})

it('shows an area both people chose', () => {
  expect(bestArea(person, mine, areas)).toBe('Sector 62')
  expect(bestArea({ ...person, area_ids: [2] }, mine, areas)).toBe('Hauz Khas')
})

it('describes study and work', () => {
  expect(workLine(person)).toBe('Student, Hindu College')
  expect(workLine({ ...person, occupation: 'professional', job_title: 'Chef', company: null })).toBe('Chef | Delhi NCR')
})

it('counts filters, with both ages as one', () => {
  expect(countFilters(noFilters)).toBe(0)
  expect(countFilters({ ...noFilters, no_smoking: true, age_min: 20, age_max: 25 })).toBe(2)
})
