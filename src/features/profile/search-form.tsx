import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import type { z } from 'zod'
import { buttonStyles } from '../../components/button-styles'
import { Choice, ChoiceGroup, TextField } from '../../components/form'
import { site } from '../../config/site'
import { addYears, todayInIndia } from '../../lib/dates'
import { useUser } from '../auth/session'
import { saveSearch, type Area } from './api'
import { flatStatuses, MAX_AREAS, openTo } from './options'
import { useAreas } from './queries'
import { searchSchema, type Search } from './schemas'
import { SectionForm, type SectionProps } from './section-form'

type Input = z.input<typeof searchSchema>

export function SearchForm(props: SectionProps) {
  const areas = useAreas()
  // The form needs the areas first: ticks can't be restored on boxes that aren't there yet.
  if (areas.data) return <LoadedSearchForm {...props} areas={areas.data} />
  if (areas.isError) {
    return (
      <div role="alert" className="grid justify-items-start gap-4">
        <p>We couldn’t load the list of areas. Check your internet connection.</p>
        <button type="button" onClick={() => void areas.refetch()} className={buttonStyles()}>
          Try again
        </button>
      </div>
    )
  }
  return (
    <div role="status" className="grid gap-4">
      <span className="sr-only">Loading areas</span>
      {[1, 2, 3].map((n) => (
        <span key={n} className="bg-cream h-24 rounded-2xl motion-safe:animate-pulse" />
      ))}
    </div>
  )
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
  const zones = [...new Set(areas.map((area) => area.zone))]

  return (
    <SectionForm form={methods} save={(values) => saveSearch(userId, values)} {...form}>
      <ChoiceGroup name="flatStatus" label="Do you have a flat?" error={errors.flatStatus?.message}>
        {Object.entries(flatStatuses).map(([value, text]) => (
          <Choice key={value} value={value} label={text} {...register('flatStatus')} />
        ))}
      </ChoiceGroup>

      <fieldset
        className="min-w-0"
        aria-describedby={`areas-hint${errors.areas || errors.flatArea ? ' areas-error' : ''}`}
      >
        <legend className="mb-1.5 font-bold">
          {hasFlat ? 'Where is your flat?' : `Where in ${site.launchCity} do you want to live?`}
        </legend>
        <p id="areas-hint" className="text-soft mb-3 text-[15px]">
          {hasFlat
            ? 'Only the area. Never share the full address on your profile.'
            : `Choose up to ${MAX_AREAS}. You have chosen ${chosen.length}.`}
        </p>
        <div className="grid gap-2">
          {zones.map((zone) => {
            const inZone = areas.filter((area) => area.zone === zone)
            const count = inZone.filter((area) => !hasFlat && chosen.includes(String(area.id))).length
            const wasChosen = inZone.some((area) => savedAreas.includes(String(area.id)))
            return (
              <details key={zone} open={wasChosen || undefined} className="group rounded-2xl bg-[#fbf3ee] px-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3.5 font-bold [&::-webkit-details-marker]:hidden">
                  {zone}
                  <span className="text-brand-deep text-[15px]">
                    {count > 0 && `${count} chosen `}
                    <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-45">
                      +
                    </span>
                  </span>
                </summary>
                <div className="flex flex-wrap gap-2 pb-4">
                  {inZone.map((area) => {
                    const id = String(area.id)
                    return hasFlat ? (
                      <Choice key={`flat-${id}`} value={id} label={area.name} {...register('flatArea')} />
                    ) : (
                      <Choice
                        key={id}
                        type="checkbox"
                        value={id}
                        label={area.name}
                        {...register('areas')}
                        disabled={chosen.length >= MAX_AREAS && !chosen.includes(id)}
                      />
                    )
                  })}
                </div>
              </details>
            )
          })}
        </div>
        {(errors.areas ?? errors.flatArea) && (
          <p id="areas-error" className="mt-2 text-[15px] font-semibold text-[#b91c1c]">
            {(errors.areas ?? errors.flatArea)?.message}
          </p>
        )}
      </fieldset>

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
