import { localArt } from '../landing/local-art'
import { usePhoto } from './queries'

export type Face = { id: string; first_name: string; photo_path: string | null; is_demo: boolean }

const colours = [
  'linear-gradient(150deg,#fdcfae,#fb9a63)',
  'linear-gradient(150deg,#f9c3b4,#e8775a)',
  'linear-gradient(150deg,#cfe3d2,#7fb08d)',
  'linear-gradient(150deg,#fbdc9b,#eea63c)',
  'linear-gradient(150deg,#d9cdec,#9c86c9)',
]

/** Someone's photo, or their initial on a colour. Fills the box around it, which also sets the size of the initial. */
export function PersonPhoto({ person }: { person: Face }) {
  const photo = usePhoto(person.photo_path)
  // Two sample people have pictures on the developer's computer only.
  const art = person.is_demo
    ? ['bg', 'cut'].map((part) => localArt(`${person.first_name.toLowerCase()}_${part}.webp`))
    : []
  const pictures = art.every(Boolean) && art.length ? (art as string[]) : photo ? [photo] : []
  if (pictures.length) {
    return pictures.map((src) => (
      <img
        key={src}
        src={src}
        alt=""
        draggable={false}
        className="absolute inset-0 size-full object-cover object-[50%_20%]"
      />
    ))
  }
  const colour = colours[parseInt(person.id.slice(-2), 16) % colours.length]
  return (
    <span
      aria-hidden="true"
      className="absolute inset-0 grid place-items-center text-white"
      style={{ background: colour }}
    >
      {[...person.first_name][0]?.toUpperCase()}
    </span>
  )
}

export function Avatar({ person, className = 'size-14 text-2xl' }: { person: Face; className?: string }) {
  return (
    <span className={`relative block flex-none overflow-hidden rounded-full font-extrabold ${className}`}>
      <PersonPhoto person={person} />
    </span>
  )
}
