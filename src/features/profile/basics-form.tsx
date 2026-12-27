import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import type { z } from 'zod'
import { Choice, ChoiceGroup, FieldError, TextField } from '../../components/form'
import { site } from '../../config/site'
import { addYears, todayInIndia } from '../../lib/dates'
import { useUser } from '../auth/session'
import { saveBasics } from './api'
import { genders } from './options'
import { basicsSchema, type Basics } from './schemas'
import { SectionForm, type SectionProps } from './section-form'

type Input = z.input<ReturnType<typeof basicsSchema>>

export function BasicsForm({ data, ...form }: SectionProps) {
  const { userId } = useUser()
  const { profile, details } = data
  const needsConsent = !profile
  const methods = useForm<Input, unknown, Basics>({
    resolver: zodResolver(basicsSchema(needsConsent)),
    defaultValues: {
      firstName: profile?.first_name ?? '',
      lastName: details?.last_name ?? '',
      dateOfBirth: details?.date_of_birth ?? '',
      gender: profile?.gender as Input['gender'],
    },
  })
  const {
    register,
    formState: { errors },
  } = methods

  return (
    <SectionForm form={methods} save={(values) => saveBasics(userId, values, needsConsent)} {...form}>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          {...register('firstName')}
          label="First name"
          hint="Shown on your profile."
          autoComplete="given-name"
          error={errors.firstName?.message}
        />
        <TextField
          {...register('lastName')}
          label="Last name (optional)"
          hint="Only you see this."
          autoComplete="family-name"
          error={errors.lastName?.message}
        />
      </div>
      <TextField
        {...register('dateOfBirth')}
        label="Date of birth"
        hint="Others see your age, never the date."
        type="date"
        autoComplete="bday"
        max={addYears(todayInIndia(), -18)}
        error={errors.dateOfBirth?.message}
      />
      <ChoiceGroup name="gender" label="Gender" error={errors.gender?.message}>
        {Object.entries(genders).map(([value, text]) => (
          <Choice key={value} value={value} label={text} {...register('gender')} />
        ))}
      </ChoiceGroup>
      {needsConsent && (
        <div className="grid gap-1.5">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              {...register('consent')}
              aria-invalid={!!errors.consent}
              aria-describedby={errors.consent ? 'consent-error' : undefined}
              className="accent-brand mt-0.5 size-6 flex-none"
            />
            <span>
              I am 18 or older, I agree to the{' '}
              <Link to="/terms" target="_blank" className="font-bold underline">
                terms of use
              </Link>
              , and I agree that {site.name} uses my answers to help me find a roommate, as described in{' '}
              <Link to="/privacy" target="_blank" className="font-bold underline">
                how we use your information
              </Link>
              .
            </span>
          </label>
          <FieldError id="consent-error">{errors.consent?.message}</FieldError>
        </div>
      )}
    </SectionForm>
  )
}
