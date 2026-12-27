import { AttributionControl, Map as MapLibre, NavigationControl, setWorkerUrl, type MapOptions } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { STYLE, warm } from './map-style'

setWorkerUrl(workerUrl)

/** The whole of Delhi NCR with room around it. Roomigo starts in this one city. */
const AROUND_DELHI: [number, number, number, number] = [75.7, 27.6, 78.7, 29.6]

type Props = {
  /** What the map shows, for people who can't see it. */
  label: string
  start: Pick<MapOptions, 'center' | 'zoom' | 'bounds' | 'fitBoundsOptions' | 'maxZoom'>
  /** A map inside a page that scrolls: moving it takes two fingers, or Ctrl and the wheel. */
  isInPage?: boolean
  /** Runs once the map can be drawn on. */
  onReady: (map: MapLibre) => void
  className?: string
}

/** The map itself. Load it with lazy(), because the library is large. */
export function MapView({ label, start, isInPage = false, onReady, className = '' }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const ready = useEffectEvent(onReady)
  const create = useEffectEvent(
    (container: HTMLElement) =>
      new MapLibre({
        ...start,
        container,
        cooperativeGestures: isInPage,
        minZoom: 7,
        maxBounds: AROUND_DELHI,
        dragRotate: false,
        pitchWithRotate: false,
        attributionControl: false,
        locale: { 'Map.Title': label },
      }),
  )

  useEffect(() => {
    let map: MapLibre
    try {
      map = create(box.current!)
    } catch (error) {
      // Old devices without WebGL 2.
      console.error('The map can’t run here', error)
      queueMicrotask(() => setState('failed'))
      return
    }
    map.touchZoomRotate.disableRotation()
    map.keyboard.disableRotation()
    map.addControl(new AttributionControl({ compact: true }))
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right')
    map.setStyle(STYLE, { transformStyle: (_, next) => warm(next) })
    map.once('style.load', () => {
      setState('ready')
      ready(map)
    })
    map.on('error', ({ error }) => {
      console.error('Map', error)
      // One missing tile doesn't matter. Without the style there is nothing to see.
      setState((now) => (now === 'loading' ? 'failed' : now))
    })
    return () => map.remove()
  }, [])

  return (
    <div className={`relative isolate overflow-hidden bg-[#fbeee6] ${className}`}>
      <div ref={box} className="size-full text-[13px]" />
      {state !== 'ready' && (
        <p role="status" className="absolute inset-0 grid place-content-center px-6 text-center font-semibold">
          {state === 'loading' ? 'Loading the map…' : 'The map can’t be shown right now. Everything else still works.'}
        </p>
      )}
    </div>
  )
}
