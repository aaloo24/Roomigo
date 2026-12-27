import { z } from 'zod'
import { site } from '../../config/site'
import { addYears, todayInIndia } from '../../lib/dates'
import { flatStatuses, genders, habits, MAX_AREAS, MAX_LANGUAGES, openTo } from './options'

// The same limits are enforced in the database (supabase/migrations).

const keys = <T extends string>(options: Record<T, string>) => Object.keys(options) as [T, ...T[]]
const pick = <T extends string>(options: Record<T, string>, message = 'Choose one') => z.enum(keys(options), message)
const text = (max: number) => z.string().trim().max(max, `Use ${max} characters or fewer`)
const optional = (max: number) => text(max).transform((value) => value || null)

/** The first setup also asks for consent. Editing later doesn't ask again. */
export const basicsSchema = (needsConsent: boolean) =>
  z.object({
    firstName: text(40).min(1, 'Enter your first name'),
    lastName: optional(60),
    dateOfBirth: z
      .string()
      .min(1, 'Enter your date of birth')
      .refine((date) => date > '1920-01-01' && date <= todayInIndia(), 'Check the year')
      .refine((date) => date > todayInIndia() || date <= addYears(todayInIndia(), -18), {
        message: `${site.name} is only for people aged 18 and over`,
      }),
    gender: pick(genders),
    consent: z.preprocess(
      (ticked) => ticked === true,
      z.boolean().refine((agreed) => agreed || !needsConsent, 'You need to agree before we can save your profile'),
    ),
  })

const optionalOther = z.string().trim()
export const workSchema = z
  .object({
    occupation: z.enum(['student', 'professional'], 'Choose one'),
    college: optionalOther,
    jobTitle: optionalOther,
    company: optionalOther,
  })
  .superRefine(({ occupation, college, jobTitle, company }, context) => {
    const check = (path: string, value: string, max: number, missing?: string) => {
      if (value.length < 2 && (missing || value.length === 1)) {
        context.addIssue({ code: 'custom', path: [path], message: missing ?? 'Write the full name' })
      } else if (value.length > max) {
        context.addIssue({ code: 'custom', path: [path], message: `Use ${max} characters or fewer` })
      }
    }
    if (occupation === 'student') check('college', college, 100, 'Enter your college or university')
    if (occupation === 'professional') {
      check('jobTitle', jobTitle, 80, 'Enter what you work as')
      check('company', company, 100)
    }
  })
  // Answers for the other choice may still be in the form, so they are dropped here.
  .transform(({ occupation, college, jobTitle, company }) =>
    occupation === 'student'
      ? { occupation, college, job_title: null, company: null }
      : { occupation, college: null, job_title: jobTitle, company: company || null },
  )

export const lifestyleSchema = z.object({
  sleep: pick(habits.sleep.options),
  food: pick(habits.food.options),
  smoking: pick(habits.smoking.options),
  drinking: pick(habits.drinking.options),
  cleanliness: pick(habits.cleanliness.options),
  guests: pick(habits.guests.options),
  languages: z
    .array(z.string())
    .min(1, 'Choose at least one language')
    .max(MAX_LANGUAGES, `Choose up to ${MAX_LANGUAGES}`),
})

export const rupees = z
  .string()
  .transform((value) => value.replace(/[₹,\s]/g, ''))
  .pipe(z.string().regex(/^\d{1,7}$/, 'Enter an amount in rupees, like 12000'))
  .transform(Number)
  .pipe(z.number().min(1000, 'Enter ₹1,000 or more').max(200000, 'Enter ₹2,00,000 or less'))

export const searchSchema = z
  .object({
    flatStatus: pick(flatStatuses),
    areas: z.array(z.string()).max(MAX_AREAS, `Choose up to ${MAX_AREAS} areas`),
    flatArea: z.string().nullish(),
    budgetMin: rupees,
    budgetMax: rupees,
    moveIn: z
      .string()
      .min(1, 'Choose a date')
      .refine((date) => date >= todayInIndia(), 'Choose today or a later date')
      .refine((date) => date <= addYears(todayInIndia(), 1), 'Choose a date within a year'),
    openTo: z.array(z.enum(keys(openTo))).min(1, 'Choose at least one'),
  })
  .superRefine((values, context) => {
    if (values.flatStatus === 'have' ? !values.flatArea : values.areas.length === 0) {
      const path = values.flatStatus === 'have' ? 'flatArea' : 'areas'
      context.addIssue({ code: 'custom', path: [path], message: 'Choose an area' })
    }
    if (values.budgetMin > values.budgetMax) {
      context.addIssue({ code: 'custom', path: ['budgetMax'], message: 'This must be more than the first amount' })
    }
  })
  .transform((values) => ({
    flat_status: values.flatStatus,
    city: site.launchCity,
    area_ids: values.flatStatus === 'have' ? [Number(values.flatArea)] : values.areas.map(Number),
    budget_min: values.budgetMin,
    budget_max: values.budgetMax,
    move_in: values.moveIn,
    open_to: values.openTo,
  }))

export const bioSchema = z.object({ bio: optional(300) })

export type Basics = z.output<ReturnType<typeof basicsSchema>>
export type Work = z.output<typeof workSchema>
export type Lifestyle = z.output<typeof lifestyleSchema>
export type Search = z.output<typeof searchSchema>
