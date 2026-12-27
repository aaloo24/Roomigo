import type { FormEvent } from 'react'
import { buttonStyles } from '../../components/button-styles'
import { Choice, ChoiceGroup, TextField } from '../../components/form'
import { Sheet } from '../../components/sheet'
import { readFilters, type RoomFilters } from './filters'
import { amenities, roomTypes, sorts } from './options'

type Props = { filters: RoomFilters; onChange: (filters: RoomFilters) => void; onClose: () => void }

export function RoomFiltersSheet({ filters, onChange, onClose }: Props) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // The boxes have the names used in the address, so the same rules read both.
    const address = new URLSearchParams([...new FormData(event.currentTarget)] as [string, string][])
    address.set('max', (address.get('max') ?? '').replace(/[₹,\s]/g, ''))
    onChange({ ...readFilters(address), kind: filters.kind })
  }
  return (
    <Sheet title="Filter rooms" onClose={onClose}>
      <form noValidate onSubmit={submit} className="grid gap-6">
        <ChoiceGroup name="sort" label="Show first">
          {Object.entries(sorts).map(([value, label]) => (
            <Choice key={value} name="sort" value={value} label={label} defaultChecked={filters.sort === value} />
          ))}
        </ChoiceGroup>
        <TextField
          label="Rent up to"
          name="max"
          prefix="₹"
          inputMode="numeric"
          placeholder="Any amount"
          autoComplete="off"
          defaultValue={filters.maxRent ?? ''}
        />
        <ChoiceGroup name="type" label="Room">
          <Choice name="type" value="" label="Doesn’t matter" defaultChecked={!filters.roomType} />
          {Object.entries(roomTypes).map(([value, label]) => (
            <Choice key={value} name="type" value={value} label={label} defaultChecked={filters.roomType === value} />
          ))}
        </ChoiceGroup>
        <ChoiceGroup name="nearby" label="Where">
          <Choice
            type="checkbox"
            name="nearby"
            value="1"
            label="Same or nearby areas"
            defaultChecked={filters.nearby}
          />
        </ChoiceGroup>
        <ChoiceGroup name="with" label="Must have">
          {Object.entries(amenities).map(([value, label]) => (
            <Choice
              key={value}
              type="checkbox"
              name="with"
              value={value}
              label={label}
              defaultChecked={(filters.amenities as string[]).includes(value)}
            />
          ))}
        </ChoiceGroup>
        <div className="grid gap-3">
          <button type="submit" className={buttonStyles()}>
            Show rooms
          </button>
          <button
            type="button"
            onClick={() => onChange({ kind: filters.kind, nearby: false, amenities: [], sort: 'best' })}
            className="cursor-pointer rounded-xl py-2.5 font-bold underline"
          >
            Clear all filters
          </button>
        </div>
      </form>
    </Sheet>
  )
}
