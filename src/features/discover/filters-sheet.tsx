import type { FormEvent } from 'react'
import { buttonStyles } from '../../components/button-styles'
import { Choice, ChoiceGroup, FieldError, TextField } from '../../components/form'
import { Sheet } from '../../components/sheet'
import { noFilters, type Filters } from './api'
import { useSaveFilters } from './queries'

const switches = [
  ['no_smoking', 'Non-smokers only'],
  ['no_drinking', 'People who don’t drink'],
  ['veg_only', 'Vegetarian, Jain or vegan'],
] as const

/** An empty or impossible age means no limit on that side. */
const age = (value: FormDataEntryValue | null, fallback: number) => {
  const years = Number(value)
  return Number.isInteger(years) && years >= 18 && years <= 99 ? years : fallback
}

function read(form: HTMLFormElement): Filters {
  const data = new FormData(form)
  const ages = [age(data.get('ageFrom'), 18), age(data.get('ageTo'), 99)]
  return {
    occupation: (data.get('occupation') as string) || null,
    flat: (data.get('flat') as string) || null,
    no_smoking: data.has('no_smoking'),
    no_drinking: data.has('no_drinking'),
    veg_only: data.has('veg_only'),
    nearby_only: data.has('nearby_only'),
    age_min: Math.min(...ages),
    age_max: Math.max(...ages),
  }
}

export function FiltersSheet({ saved, hasFlat, onClose }: { saved: Filters; hasFlat: boolean; onClose: () => void }) {
  const save = useSaveFilters(onClose)
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    save.mutate(read(event.currentTarget))
  }

  return (
    <Sheet title="Filters" onClose={onClose}>
      <form onSubmit={submit} className="grid gap-6">
        <ChoiceGroup name="occupation" label="Study or work">
          <Choice name="occupation" value="" label="Everyone" defaultChecked={!saved.occupation} />
          <Choice name="occupation" value="student" label="Students" defaultChecked={saved.occupation === 'student'} />
          <Choice
            name="occupation"
            value="professional"
            label="Working"
            defaultChecked={saved.occupation === 'professional'}
          />
        </ChoiceGroup>
        {/* Two people who each have a flat are never shown to each other, so there is nothing to choose. */}
        {!hasFlat && (
          <ChoiceGroup name="flat" label="Flat">
            <Choice name="flat" value="" label="Doesn’t matter" defaultChecked={!saved.flat} />
            <Choice name="flat" value="have" label="Has a flat" defaultChecked={saved.flat === 'have'} />
            <Choice name="flat" value="need" label="Still looking" defaultChecked={saved.flat === 'need'} />
          </ChoiceGroup>
        )}
        <ChoiceGroup name="must" label="Only show me">
          {switches.map(([name, text]) => (
            <Choice key={name} type="checkbox" name={name} label={text} defaultChecked={saved[name]} />
          ))}
          <Choice type="checkbox" name="nearby_only" label="Same or nearby areas" defaultChecked={saved.nearby_only} />
        </ChoiceGroup>
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="Age from"
            name="ageFrom"
            type="number"
            inputMode="numeric"
            min={18}
            max={99}
            placeholder="18"
            defaultValue={saved.age_min > 18 ? saved.age_min : ''}
          />
          <TextField
            label="Age up to"
            name="ageTo"
            type="number"
            inputMode="numeric"
            min={18}
            max={99}
            placeholder="99"
            defaultValue={saved.age_max < 99 ? saved.age_max : ''}
          />
        </div>
        <div className="grid gap-3">
          <button type="submit" disabled={save.isPending} className={buttonStyles()}>
            {save.isPending ? 'Saving…' : 'Show people'}
          </button>
          <button
            type="button"
            disabled={save.isPending}
            onClick={() => save.mutate(noFilters)}
            className="cursor-pointer rounded-xl py-2.5 font-bold underline"
          >
            Clear all filters
          </button>
          <div role="alert" className="empty:hidden">
            <FieldError>
              {save.isError && 'We couldn’t save your filters. Check your internet connection and try again.'}
            </FieldError>
          </div>
        </div>
      </form>
    </Sheet>
  )
}
