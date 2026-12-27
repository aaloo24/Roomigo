import { Link } from 'react-router'

type Props = { label: string; items: { to: string; text: string; isCurrent: boolean }[] }

/** Two or more views of the same screen, side by side. */
export function Segments({ label, items }: Props) {
  return (
    <nav
      aria-label={label}
      className="mx-auto flex w-fit rounded-full bg-white p-1 shadow-[0_10px_26px_-14px_rgba(150,70,30,.4)]"
    >
      {items.map(({ to, text, isCurrent }) => (
        <Link
          key={to}
          to={to}
          aria-current={isCurrent ? 'page' : undefined}
          className="aria-[current=page]:bg-night grid min-h-11 min-w-28 place-items-center rounded-full px-5 font-bold transition-colors aria-[current=page]:text-white"
        >
          {text}
        </Link>
      ))}
    </nav>
  )
}
