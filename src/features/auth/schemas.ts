import { z } from 'zod'

export const emailSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a full email address, like name@example.com')),
})
export const codeSchema = z.object({
  code: z
    .string()
    .transform((value) => value.replace(/\s/g, ''))
    .pipe(z.string().regex(/^\d{6,10}$/, 'Enter the number from the email')),
})
