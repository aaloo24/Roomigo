import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import type { z } from 'zod'
import { Choice, ChoiceGroup, TextField } from '../../components/form'
import { useUser } from '../auth/session'
import { saveWork } from './api'
import { occupations } from './options'
import { workSchema, type Work } from './schemas'
import { SectionForm, type SectionProps } from './section-form'

type Input = z.input<typeof workSchema>

export function WorkForm({ data: { profile }, ...form }: SectionProps) {
  const { userId } = useUser()
  const methods = useForm<Input, unknown, Work>({
    resolver: zodResolver(workSchema),
    defaultValues: {
      occupation: profile?.occupation as Input['occupation'],
      college: profile?.college ?? '',
      jobTitle: profile?.job_title ?? '',
      company: profile?.company ?? '',
    },
  })
  const {
    register,
    control,
    formState: { errors },
  } = methods
  const occupation = useWatch({ control, name: 'occupation' })

  return (
    <SectionForm form={methods} save={(values) => saveWork(userId, values)} {...form}>
      <ChoiceGroup name="occupation" label="Right now" error={errors.occupation?.message}>
        {Object.entries(occupations).map(([value, text]) => (
          <Choice key={value} value={value} label={text} {...register('occupation')} />
        ))}
      </ChoiceGroup>
      {occupation === 'student' && (
        <TextField
          {...register('college')}
          label="College or university"
          autoComplete="off"
          error={errors.college?.message}
        />
      )}
      {occupation === 'professional' && (
        <>
          <TextField
            {...register('jobTitle')}
            label="What you work as"
            placeholder="Software engineer"
            autoComplete="organization-title"
            error={errors.jobTitle?.message}
          />
          <TextField
            {...register('company')}
            label="Company (optional)"
            autoComplete="organization"
            error={errors.company?.message}
          />
        </>
      )}
    </SectionForm>
  )
}
