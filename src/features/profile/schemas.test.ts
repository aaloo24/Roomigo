import { expect, test } from 'vitest'
import { addYears, todayInIndia } from '../../lib/dates'
import { firstUnfinished, type MyProfile } from './api'
import { basicsSchema, searchSchema, workSchema } from './schemas'

const problems = (result: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) =>
  result.error?.issues.map((issue) => issue.path.join('.')) ?? []

const search = {
  flatStatus: 'need',
  areas: ['3', '5'],
  flatArea: null,
  budgetMin: '₹10,000',
  budgetMax: '15000',
  moveIn: todayInIndia(),
  openTo: ['woman'],
} as const

test('lets someone join on their 18th birthday and not a day earlier', () => {
  const today = todayInIndia()
  const person = { firstName: ' Asha ', lastName: '', gender: 'woman', consent: true } as const
  const birthday = addYears(today, -18)
  expect(basicsSchema(true).parse({ ...person, dateOfBirth: birthday })).toMatchObject({
    firstName: 'Asha',
    lastName: null,
  })
  const dayLater = new Date(Date.parse(birthday) + 86_400_000).toISOString().slice(0, 10)
  expect(problems(basicsSchema(true).safeParse({ ...person, dateOfBirth: dayLater }))).toEqual(['dateOfBirth'])
})

test('asks for consent only the first time', () => {
  const person = { firstName: 'Asha', lastName: 'Rao', gender: 'woman', dateOfBirth: '2000-01-01' } as const
  expect(problems(basicsSchema(true).safeParse(person))).toEqual(['consent'])
  expect(basicsSchema(false).safeParse(person).success).toBe(true)
})

test('drops the answers that belong to the other occupation', () => {
  const answers = { college: 'Hindu College', jobTitle: 'Analyst', company: '' }
  expect(workSchema.parse({ occupation: 'student', ...answers })).toEqual({
    occupation: 'student',
    college: 'Hindu College',
    job_title: null,
    company: null,
  })
  expect(workSchema.parse({ occupation: 'professional', ...answers })).toMatchObject({ college: null, company: null })
  expect(problems(workSchema.safeParse({ occupation: 'student', ...answers, college: '' }))).toEqual(['college'])
})

test('reads rupees the way people write them and checks the order', () => {
  expect(searchSchema.parse(search)).toMatchObject({ budget_min: 10000, budget_max: 15000, area_ids: [3, 5] })
  expect(problems(searchSchema.safeParse({ ...search, budgetMin: '20000' }))).toEqual(['budgetMax'])
  expect(problems(searchSchema.safeParse({ ...search, budgetMin: 'ten' }))).toEqual(['budgetMin'])
})

test('someone with a flat gives its one area', () => {
  expect(problems(searchSchema.safeParse({ ...search, flatStatus: 'have' }))).toEqual(['flatArea'])
  expect(searchSchema.parse({ ...search, flatStatus: 'have', flatArea: '7' }).area_ids).toEqual([7])
})

test('carries on at the first step without answers', () => {
  const row = {} as never
  const nothing: MyProfile = { profile: null, details: null, lifestyle: null, preferences: null }
  expect(firstUnfinished(nothing)).toBe('basics')
  const basics = { ...nothing, details: row, profile: { occupation: null } as never }
  expect(firstUnfinished(basics)).toBe('work')
  const work = { ...basics, profile: { occupation: 'student' } as never }
  expect(firstUnfinished(work)).toBe('lifestyle')
  expect(firstUnfinished({ ...work, lifestyle: row })).toBe('search')
  expect(firstUnfinished({ ...work, lifestyle: row, preferences: row })).toBe('photo')
})
