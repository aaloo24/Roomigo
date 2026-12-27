import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import type { z } from 'zod'
import { Choice, ChoiceGroup, TextField } from '../../components/form'
import { site } from '../../config/site'
import { addYears, todayInIndia } from '../../lib/dates'
import { useUser } from '../auth/session'
import { saveSearch, type Area } from './api'
import { AreaPicker, WithAreas } from './area-picker'
import { flatStatuses, openTo } from './options'
import { searchSchema, type Search } from './schemas'
import { SectionForm, type SectionProps } from './section-form'

type Input = z.input<typeof searchSchema>

export function SearchForm(props: SectionProps) {
  return <WithAreas>{(areas) => <LoadedSearchForm {...props} areas={areas} />}</WithAreas>
}

function LoadedSearchForm({ data: { preferences: saved }, areas, ...form }: SectionProps & { areas: Area[] }) {
  const { userId } = useUser()
  const savedAreas = saved?.area_ids.map(String) ?? []
  const hadFlat = saved?.flat_status === 'have'
  const methods = useForm<Input, unknown, Search>({
    resolver: zodResolver(searchSchema),
    defaultValues: {
      flatStatus: saved?.flat_status as Input['flatStatus'],
      areas: hadFlat ? [] : savedAreas,
      flatArea: hadFlat ? savedAreas[0] : null,
      budgetMin: saved?.budget_min.toString() ?? '',
      budgetMax: saved?.budget_max.toString() ?? '',
      moveIn: saved?.move_in ?? '',
      openTo: (saved?.open_to ?? []) as Input['openTo'],
    },
  })
  const {
    register,
    control,
    formState: { errors },
  } = methods
  const [flatStatus, chosen = []] = useWatch({ control, name: ['flatStatus', 'areas'] })
  const hasFlat = flatStatus === 'have'

  return (
    <SectionForm form={methods} save={(values) => saveSearch(userId, values)} {...form}>
      <ChoiceGroup name="flatStatus" label="Do you have a flat?" error={errors.flatStatus?.message}>
        {Object.entries(flatStatuses).map(([value, text]) => (
          <Choice key={value} value={value} label={text} {...register('flatStatus')} />
        ))}
      </ChoiceGroup>

      <AreaPicker
        areas={areas}
        single={hasFlat ? register('flatArea') : undefined}
        many={register('areas')}
        chosen={chosen}
        saved={savedAreas}
        legend={hasFlat ? 'Where is your flat?' : `Where in ${site.launchCity} do you want to live?`}
        error={(errors.areas ?? errors.flatArea)?.message}
      />

      <fieldset className="min-w-0">
        <legend className="mb-1.5 font-bold">
          {hasFlat ? 'Monthly rent for your flatmate' : 'Your share of the rent each month'}
        </legend>
        <div className="grid grid-cols-2 gap-3">
          <TextField
            {...register('budgetMin')}
            label="From"
            prefix="₹"
            inputMode="numeric"
            placeholder="10000"
            autoComplete="off"
            error={errors.budgetMin?.message}
          />
          <TextField
            {...register('budgetMax')}
            label="Up to"
            prefix="₹"
            inputMode="numeric"
            placeholder="15000"
            autoComplete="off"
            error={errors.budgetMax?.message}
          />
        </div>
      </fieldset>

      <TextField
        {...register('moveIn')}
        label={hasFlat ? 'When can they move in?' : 'When do you want to move?'}
        hint="A rough date is fine. You can change it later."
        type="date"
        min={todayInIndia()}
        max={addYears(todayInIndia(), 1)}
        error={errors.moveIn?.message}
      />

      <ChoiceGroup
        name="openTo"
        label="Who are you comfortable living with?"
        hint="Choose all that apply. You’ll only meet people who are also comfortable living with you."
        error={errors.openTo?.message}
      >
        {Object.entries(openTo).map(([value, text]) => (
          <Choice key={value} type="checkbox" value={value} label={text} {...register('openTo')} />
        ))}
      </ChoiceGroup>
    </SectionForm>
  )
}
