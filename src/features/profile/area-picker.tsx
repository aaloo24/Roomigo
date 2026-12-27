import type { ReactNode } from 'react'
import type { UseFormRegisterReturn } from 'react-hook-form'
import { buttonStyles } from '../../components/button-styles'
import { Choice } from '../../components/form'
import type { Area } from './api'
import { MAX_AREAS } from './options'
import { useAreas } from './queries'

/** Shows a form once the areas are here: ticks can't be restored on boxes that aren't there yet. */
export function WithAreas({ children }: { children: (areas: Area[]) => ReactNode }) {
  const areas = useAreas()
  if (areas.data) return children(areas.data)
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

type Props = {
  areas: Area[]
  /** For a flat, which is in one area. Without it, several can be chosen. */
  single?: UseFormRegisterReturn
  many: UseFormRegisterReturn
  chosen: string[]
  /** Areas chosen earlier. Their part of the city starts open. */
  saved: string[]
  legend: string
  error?: string
}

export function AreaPicker({ areas, single, many, chosen, saved, legend, error }: Props) {
  const zones = [...new Set(areas.map((area) => area.zone))]
  return (
    <fieldset className="min-w-0" aria-describedby={`areas-hint${error ? ' areas-error' : ''}`}>
      <legend className="mb-1.5 font-bold">{legend}</legend>
      <p id="areas-hint" className="text-soft mb-3 text-[15px]">
        {single
          ? 'Only the area. Never share the full address on your profile.'
          : `Choose up to ${MAX_AREAS}. You have chosen ${chosen.length}.`}
      </p>
      <div className="grid gap-2">
        {zones.map((zone) => {
          const inZone = areas.filter((area) => area.zone === zone)
          const count = inZone.filter((area) => !single && chosen.includes(String(area.id))).length
          const wasChosen = inZone.some((area) => saved.includes(String(area.id)))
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
                  return single ? (
                    <Choice key={`flat-${id}`} value={id} label={area.name} {...single} />
                  ) : (
                    <Choice
                      key={id}
                      type="checkbox"
                      value={id}
                      label={area.name}
                      {...many}
                      disabled={chosen.length >= MAX_AREAS && !chosen.includes(id)}
                    />
                  )
                })}
              </div>
            </details>
          )
        })}
      </div>
      {error && (
        <p id="areas-error" className="mt-2 text-[15px] font-semibold text-[#b91c1c]">
          {error}
        </p>
      )}
    </fieldset>
  )
}
