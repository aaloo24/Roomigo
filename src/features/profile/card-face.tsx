import type { ReactNode } from 'react'
import { Icon, type IconName } from '../../components/icon'

type Props = {
  photo: ReactNode
  /** Over the photo: badges and swipe marks. */
  overlay?: ReactNode
  title: ReactNode
  titleAs?: 'h2' | 'h3'
  work: ReactNode
  chips: [IconName, ReactNode][]
  bio?: string | null
  /** A round button in the lower right corner. */
  corner?: ReactNode
  className?: string
  photoClassName?: string
}

/** How a person's card looks, on their own profile and in the deck. */
export function CardFace({
  photo,
  overlay,
  title,
  titleAs: Title = 'h2',
  work,
  chips,
  bio,
  corner,
  className = '',
  photoClassName = '',
}: Props) {
  return (
    <article
      className={`flex flex-col rounded-[30px] bg-white p-2 shadow-[0_26px_44px_-22px_rgba(120,60,30,.45),0_4px_14px_-6px_rgba(120,60,30,.16)] ${className}`}
    >
      <div
        className={`relative grid place-items-center overflow-hidden rounded-[23px_23px_4px_4px] bg-[linear-gradient(150deg,#fdcfae,#fb9a63)] text-[110px] leading-none font-extrabold text-white ${photoClassName}`}
      >
        {photo}
        {overlay}
      </div>
      <div
        className={`relative grid gap-2 px-3 pt-3 pb-3 text-left ${corner ? 'min-h-[132px] content-start pr-[68px]' : ''}`}
      >
        <Title className="text-[25px] break-words">{title}</Title>
        <p className="text-[14.5px] font-semibold break-words text-[#33303a]">{work}</p>
        <p className="flex flex-wrap gap-2 text-sm font-semibold">
          {chips.map(([icon, text]) => (
            <span key={icon} className="inline-flex min-h-8 items-center gap-1.5 rounded-[11px] bg-[#f7efec] px-2.5">
              <Icon name={icon} className="size-4" />
              {text}
            </span>
          ))}
        </p>
        {bio && <p className="line-clamp-3 text-[14.5px] leading-snug break-words">{bio}</p>}
        {corner && <div className="absolute right-2.5 bottom-2.5">{corner}</div>}
      </div>
    </article>
  )
}
