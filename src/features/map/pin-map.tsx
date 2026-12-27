import type { Map } from 'maplibre-gl'
import { useState } from 'react'
import { buttonStyles } from '../../components/button-styles'
import { roundSpot, type Spot } from './geo'
import { MapView } from './map-view'

type Props = { start: Spot; hasPin: boolean; onChoose: (spot: Spot) => void; onCancel: () => void }

/** The circle stays in the middle and the map moves under it, which works by touch, mouse and arrow keys. */
export default function PinMap({ start, hasPin, onChoose, onCancel }: Props) {
  const [map, setMap] = useState<Map>()
  return (
    <div className="grid gap-3">
      <div className="relative">
        <MapView
          label="Move the map until the circle covers your street"
          start={{ center: [start.lng, start.lat], zoom: hasPin ? 14.5 : 13.2, maxZoom: 16 }}
          onReady={setMap}
          className="h-[340px] rounded-[22px]"
        />
        {map && (
          <span className="border-brand bg-brand/20 pointer-events-none absolute top-1/2 left-1/2 size-24 -translate-1/2 rounded-full border-[3px]" />
        )}
      </div>
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          disabled={!map}
          onClick={() => onChoose(roundSpot(map!.getCenter()))}
          className={buttonStyles({ className: 'min-h-12 rounded-2xl px-5' })}
        >
          Use this spot
        </button>
        <button type="button" onClick={onCancel} className="cursor-pointer rounded-xl px-4 py-2.5 font-bold underline">
          Cancel
        </button>
      </div>
    </div>
  )
}
