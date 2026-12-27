import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { showDate } from '../../lib/dates'
import { count, topOf } from './numbers'

export type Point = { day: string; value: number }
type Props = { title: string; hint: string; points: Point[]; kind: 'line' | 'bars' }

const shortDate = (day: string) =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(
    new Date(`${day}T00:00:00Z`),
  )

/** One number a day. Point at it, or focus it and use the arrow keys, to read a day. The table has every value. */
export function Chart({ title, hint, points, kind }: Props) {
  const [picked, setPicked] = useState<number>()
  const last = points.length - 1
  const at = picked === undefined ? undefined : points[Math.min(picked, last)]
  const index = Math.min(picked ?? last, last)
  const top = topOf(points.map((point) => point.value))
  // The middle of each day's slot, in percent.
  const x = (position: number) => ((position + 0.5) / points.length) * 100
  const y = (value: number) => (value / top) * 100

  const point = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const position = Math.floor(((event.clientX - box.left) / box.width) * points.length)
    setPicked(Math.max(0, Math.min(last, position)))
  }
  const onKey = (event: KeyboardEvent) => {
    const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: last }[event.key]
    if (next === undefined) return
    event.preventDefault()
    setPicked(Math.max(0, Math.min(last, next)))
  }

  return (
    <section aria-label={title} className="grid min-w-0 content-start rounded-[28px] bg-white p-5 sm:p-6">
      <h3 className="text-lg">{title}</h3>
      <p className="text-soft text-[14.5px]">{hint}</p>
      <div className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 text-[13px] tabular-nums">
        <div aria-hidden="true" className="text-soft relative h-40 min-w-6 text-right">
          <span className="invisible">{count(top)}</span>
          {[top, top / 2, 0].map((tick) => (
            <span
              key={tick}
              className="absolute right-0 translate-y-1/2 leading-none"
              style={{ bottom: `${y(tick)}%` }}
            >
              {count(tick)}
            </span>
          ))}
        </div>
        <div
          role="slider"
          tabIndex={0}
          aria-label={`${title}, by day`}
          aria-valuemin={0}
          aria-valuemax={last}
          aria-valuenow={index}
          aria-valuetext={points[index] && `${showDate(points[index].day)}: ${count(points[index].value)}`}
          onPointerMove={point}
          onPointerDown={point}
          onPointerLeave={() => setPicked(undefined)}
          onFocus={(event) => event.currentTarget.matches(':focus-visible') && setPicked(index)}
          onBlur={() => setPicked(undefined)}
          onKeyDown={onKey}
          className="relative h-40 cursor-crosshair touch-pan-y"
        >
          {[0, 50, 100].map((height) => (
            <span key={height} className="absolute inset-x-0 h-px bg-[#efe3dc]" style={{ bottom: `${height}%` }} />
          ))}
          {kind === 'line' ? (
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="absolute inset-0 size-full overflow-visible"
            >
              <polygon
                points={`${x(0)},100 ${points.map((one, i) => `${x(i)},${100 - y(one.value)}`).join(' ')} ${x(last)},100`}
                className="fill-brand opacity-10"
              />
              <polyline
                points={points.map((one, i) => `${x(i)},${100 - y(one.value)}`).join(' ')}
                fill="none"
                vectorEffect="non-scaling-stroke"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
                className="stroke-brand"
              />
            </svg>
          ) : (
            points.map((one, i) => (
              <span
                key={one.day}
                className={`bg-brand absolute bottom-0 max-w-6 -translate-x-1/2 rounded-t-[4px] ${at && index !== i ? 'opacity-45' : ''}`}
                style={{ left: `${x(i)}%`, height: `${y(one.value)}%`, width: `calc(${100 / points.length}% - 2px)` }}
              />
            ))
          )}
          {at && (
            <>
              {kind === 'line' && (
                <>
                  <span className="absolute inset-y-0 w-px bg-[#8d8288]" style={{ left: `${x(index)}%` }} />
                  <span
                    className="bg-brand absolute size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full ring-2 ring-white"
                    style={{ left: `${x(index)}%`, bottom: `${y(at.value)}%` }}
                  />
                </>
              )}
              <span
                className="bg-night pointer-events-none absolute -top-3 z-1 grid -translate-y-1/2 rounded-xl px-3 py-1.5 text-center leading-tight whitespace-nowrap text-white"
                style={{ left: `${x(index)}%`, transform: `translate(-${x(index)}%, -50%)` }}
              >
                <b className="text-base">{count(at.value)}</b>
                {showDate(at.day)}
              </span>
            </>
          )}
        </div>
        <span />
        <div aria-hidden="true" className="text-soft mt-2 flex justify-between">
          <span>{points[0] && shortDate(points[0].day)}</span>
          <span>Today</span>
        </div>
      </div>
      <details className="mt-3 text-[14.5px]">
        <summary className="w-fit cursor-pointer py-1 font-bold">Show as a table</summary>
        <div tabIndex={0} role="region" aria-label={`${title}, table`} className="mt-2 max-h-56 overflow-y-auto">
          <table className="w-full tabular-nums">
            <thead className="sr-only">
              <tr>
                <th scope="col">Day</th>
                <th scope="col">{title}</th>
              </tr>
            </thead>
            <tbody>
              {points.toReversed().map((one) => (
                <tr key={one.day} className="border-b border-[#f3e4dc]">
                  <th scope="row" className="py-1.5 text-left font-medium">
                    {showDate(one.day)}
                  </th>
                  <td className="text-right font-bold">{count(one.value)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}
