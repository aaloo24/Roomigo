import { useState } from 'react'
import { Failed } from '../../components/failed'
import { TextField } from '../../components/form'
import { Icon } from '../../components/icon'
import { Sheet } from '../../components/sheet'
import { placeKinds, useChoosePlace, usePlaces, type Place, type PlaceKind } from './places'

const SHOWN = 6

/** Finds places by any part of their name, in any order of words. */
const matches = ({ name }: Place, search: string) =>
  search
    .toLowerCase()
    .split(/\s+/)
    .every((word) => name.toLowerCase().includes(word))

/** Choose the college, office or station that distances to rooms start from. */
export function PlaceSheet({ chosen, onClose }: { chosen?: Place; onClose: () => void }) {
  const places = usePlaces()
  const choose = useChoosePlace(onClose)
  const [search, setSearch] = useState('')
  const found = places.data?.filter((place) => matches(place, search.trim())) ?? []

  return (
    <Sheet title="Where do you go most days?" onClose={onClose}>
      <div className="grid gap-5">
        <TextField
          name="place"
          label="College, office or metro station"
          hint="Rooms then show how far they are from it. Only you can see this."
          placeholder="Amity, Cyber City, Hauz Khas"
          autoComplete="off"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Failed when={choose.isError || places.isError} />
        {places.isPending && <p role="status">Loading places…</p>}
        {(['college', 'office', 'metro'] satisfies PlaceKind[]).map((kind) => {
          const ofKind = found.filter((place) => place.kind === kind)
          if (!ofKind.length) return null
          return (
            <section key={kind} aria-label={placeKinds[kind].many}>
              <h3 className="mb-2 flex items-center gap-2 text-[17px]">
                <Icon name={placeKinds[kind].icon} className="text-brand size-5" />
                {placeKinds[kind].many}
              </h3>
              <ul className="grid gap-1.5">
                {ofKind.slice(0, SHOWN).map((place) => (
                  <li key={place.id}>
                    <button
                      type="button"
                      disabled={choose.isPending}
                      aria-pressed={place.id === chosen?.id}
                      onClick={() => choose.mutate(place)}
                      className="aria-pressed:border-brand flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border-[1.5px] border-[#ecd8cc] bg-white px-4 py-2 text-left font-semibold"
                    >
                      {place.name}
                      {place.id === chosen?.id && <Icon name="check" className="text-good-ink size-5" />}
                    </button>
                  </li>
                ))}
              </ul>
              {ofKind.length > SHOWN && (
                <p className="text-soft mt-1.5 text-[15px]">
                  {ofKind.length - SHOWN} more. Type a few letters to find yours.
                </p>
              )}
            </section>
          )
        })}
        {places.data && !found.length && (
          <p role="status">We don’t have that one yet. Choose the metro station closest to it.</p>
        )}
        {chosen && (
          <button
            type="button"
            disabled={choose.isPending}
            onClick={() => choose.mutate(null)}
            className="cursor-pointer rounded-xl py-2.5 font-bold underline"
          >
            Remove {chosen.name}
          </button>
        )}
      </div>
    </Sheet>
  )
}
