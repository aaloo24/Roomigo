import { lazy, Suspense, useState } from 'react'
import { buttonStyles } from '../../components/button-styles'
import { Icon } from '../../components/icon'
import type { Area } from '../profile/api'
import type { Spot } from './geo'

const PinMap = lazy(() => import('./pin-map'))

type Props = { area?: Area; pin: Spot | null; onChange: (pin: Spot | null) => void }

/** An optional, rough place for a flat on the map. */
export function PinField({ area, pin, onChange }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  if (!area) return null
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 font-bold">On the map (optional)</legend>
      <p className="text-soft mb-3 text-[15px]">
        Rooms with a pin show how far they are from colleges and the metro. People see a circle about 800 metres wide.
        The exact spot is never saved.
      </p>
      {isOpen ? (
        <Suspense fallback={<div className="h-[340px] rounded-[22px] bg-[#fbeee6]" />}>
          <PinMap
            key={area.id}
            start={pin ?? area}
            hasPin={!!pin}
            onChoose={(spot) => {
              onChange(spot)
              setIsOpen(false)
            }}
            onCancel={() => setIsOpen(false)}
          />
        </Suspense>
      ) : (
        <div className="flex flex-wrap items-center gap-2.5">
          {pin && (
            <p role="status" className="flex items-center gap-1.5 font-semibold">
              <Icon name="check" className="text-good-ink size-5" />
              Pin added in {area.name}
            </p>
          )}
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className={buttonStyles({ tone: 'plain', className: 'min-h-12 rounded-2xl px-5 text-base' })}
          >
            <Icon name="pin" />
            {pin ? 'Move the pin' : 'Add a pin'}
          </button>
          {pin && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="cursor-pointer rounded-xl px-3 py-2.5 font-bold underline"
            >
              Remove the pin
            </button>
          )}
        </div>
      )}
    </fieldset>
  )
}
