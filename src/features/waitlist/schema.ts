import { z } from 'zod'
import { site } from '../../config/site'

export const OTHER_CITY = 'other'
export const cityOptions = [site.launchCity, ...site.otherCities]

// The same limits are enforced in the database (supabase/migrations).
export const waitlistSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .pipe(z.email('Enter a full email address, like name@example.com').max(254, 'That email address is too long')),
    city: z.string().min(1, 'Choose your city'),
    otherCity: z.string().trim().max(60, 'Use 60 characters or fewer'),
  })
  .refine((v) => v.city !== OTHER_CITY || v.otherCity.length >= 2, {
    path: ['otherCity'],
    message: 'Type the name of your city',
  })
  .transform(({ email, city, otherCity }) => ({ email, city: city === OTHER_CITY ? otherCity : city }))

export type WaitlistInput = z.input<typeof waitlistSchema>
export type WaitlistEntry = z.output<typeof waitlistSchema>
