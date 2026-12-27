import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import type { z } from 'zod'
import { Choice, ChoiceGroup } from '../../components/form'
import { useUser } from '../auth/session'
import { saveLifestyle } from './api'
import { habitNames, habits, languages, MAX_LANGUAGES } from './options'
import { lifestyleSchema, type Lifestyle } from './schemas'
import { SectionForm, type SectionProps } from './section-form'

type Input = z.input<typeof lifestyleSchema>

export function LifestyleForm({ data: { lifestyle }, ...form }: SectionProps) {
  const { userId } = useUser()
  const methods = useForm<Input, unknown, Lifestyle>({
    resolver: zodResolver(lifestyleSchema),
    defaultValues: (lifestyle ?? { languages: [] }) as Partial<Input>,
  })
  const {
    register,
    control,
    formState: { errors },
  } = methods
  const spoken = useWatch({ control, name: 'languages' }) ?? []

  return (
    <SectionForm form={methods} save={(values) => saveLifestyle(userId, values)} {...form}>
      <p className="text-soft -mt-3">Be honest. There are no wrong answers, only wrong flatmates.</p>
      {habitNames.map((name) => (
        <ChoiceGroup key={name} name={name} label={habits[name].question} error={errors[name]?.message}>
          {Object.entries(habits[name].options).map(([value, text]) => (
            <Choice key={value} value={value} label={text} {...register(name)} />
          ))}
        </ChoiceGroup>
      ))}
      <ChoiceGroup name="languages" label="Which languages do you speak?" error={errors.languages?.message}>
        {languages.map((language) => (
          <Choice
            key={language}
            type="checkbox"
            value={language}
            label={language}
            {...register('languages')}
            disabled={spoken.length >= MAX_LANGUAGES && !spoken.includes(language)}
          />
        ))}
      </ChoiceGroup>
    </SectionForm>
  )
}
