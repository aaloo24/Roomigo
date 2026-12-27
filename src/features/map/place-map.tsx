import { LngLatBounds, Marker } from 'maplibre-gl'
import { around, circle, type Spot } from './geo'
import { MapView } from './map-view'
import { pinElement } from './pin-element'
import type { Place } from './places'

export type Numbered = Place & { number: number }
type Props = {
  label: string
  spots: Spot[]
  /** How big the circles are, in kilometres. */
  radius: number
  nearby: Numbered[]
  mine?: Place
}

/** Where a room roughly is, with what is around it. */
export default function PlaceMap({ label, spots, radius, nearby, mine }: Props) {
  // Corners a little outside the circles.
  const margin = radius / 80
  const edges = spots.flatMap(({ lat, lng }) => [
    { lat: lat - margin, lng: lng - margin },
    { lat: lat + margin, lng: lng + margin },
  ])
  return (
    <MapView
      isInPage
      label={label}
      start={{
        bounds: new LngLatBounds(around([...edges, ...nearby])),
        fitBoundsOptions: { padding: 36, maxZoom: 14.5 },
        maxZoom: 16,
      }}
      onReady={(map) => {
        map.addSource('here', {
          type: 'geojson',
          data: { type: 'FeatureCollection', features: spots.map((spot) => circle(spot, radius)) },
        })
        map.addLayer({
          id: 'here',
          type: 'fill',
          source: 'here',
          paint: { 'fill-color': '#fe5c06', 'fill-opacity': 0.2 },
        })
        map.addLayer({
          id: 'here-edge',
          type: 'line',
          source: 'here',
          paint: { 'line-color': '#fe5c06', 'line-width': 2.5 },
        })
        for (const place of nearby) {
          const element = document.createElement('div')
          element.className = `map-dot map-dot-${place.kind}`
          element.textContent = `${place.number}`
          new Marker({ element }).setLngLat(place).addTo(map)
        }
        if (mine) {
          new Marker({ element: pinElement(mine.name, undefined, 'place'), anchor: 'bottom' })
            .setLngLat(mine)
            .addTo(map)
        }
      }}
      className="h-[320px] rounded-[22px]"
    />
  )
}
