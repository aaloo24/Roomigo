import {
  animate,
  AnimatePresence,
  motion,
  useIsPresent,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
  type PanInfo,
} from 'framer-motion'
import { useEffect, useLayoutEffect, type PointerEvent } from 'react'
import { Icon } from '../../components/icon'
import { localArt } from '../landing/local-art'
import type { Area } from '../profile/api'
import { CardFace } from '../profile/card-face'
import { shortBudget } from '../profile/options'
import { usePhoto } from '../profile/queries'
import type { Action, Person } from './api'
import { bestArea, workLine, type Mine } from './explain'

const THROW_DISTANCE = 115

const place = {
  here: { x: 0, y: 0, opacity: 1, transition: { type: 'spring' as const, stiffness: 210, damping: 19 } },
  gone: (action: Action) => ({
    ...(action === 'super' ? { y: -900 } : { x: action === 'key' ? 760 : -760, y: 60 }),
    opacity: 0,
    // A spring carries on with the speed of the hand.
    transition: { type: 'spring' as const, stiffness: 60, damping: 16, opacity: { delay: 0.25, duration: 0.2 } },
  }),
}

const colours = [
  'linear-gradient(150deg,#fdcfae,#fb9a63)',
  'linear-gradient(150deg,#f9c3b4,#e8775a)',
  'linear-gradient(150deg,#cfe3d2,#7fb08d)',
  'linear-gradient(150deg,#fbdc9b,#eea63c)',
  'linear-gradient(150deg,#d9cdec,#9c86c9)',
]

function PersonPhoto({ person }: { person: Person }) {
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
    <span aria-hidden="true" className="absolute inset-0 grid place-items-center" style={{ background: colour }}>
      {[...person.first_name][0]?.toUpperCase()}
    </span>
  )
}

type CardProps = {
  person: Person
  mine: Mine
  areas: Area[]
  isTop: boolean
  /** 0 to 1: how far the top card has been pulled away. The next card rises with it. */
  pull: MotionValue<number>
  onAction: (action: Action) => void
  onWhy: () => void
}

function DeckCard({ person, mine, areas, isTop, pull, onAction, onWhy }: CardProps) {
  const isPresent = useIsPresent()
  const isStill = useReducedMotion()
  const isLive = isTop && isPresent
  const x = useMotionValue(0)
  const rotate = useTransform(x, (value) => value * 0.045)
  const yes = useTransform(x, [20, 120], [0, 1])
  const no = useTransform(x, [-20, -120], [0, 1])

  // 1 is waiting behind, 0 is in front.
  const depth = useMotionValue(isTop ? 0 : 1)
  const scale = useTransform(depth, (value) => 1 - value * 0.08)
  const y = useTransform(depth, (value) => value * 16)
  const lean = useTransform(depth, (value) => 4.4 * (1 - value))
  const opacity = useTransform(depth, (value) => Math.min(1, (1 - value) * 3.2))

  const tilt = { stiffness: 160, damping: 20 }
  const pointerX = useMotionValue(0)
  const pointerY = useMotionValue(0)
  const rotateY = useSpring(
    useTransform(pointerX, (value) => value * 9),
    tilt,
  )
  const rotateX = useSpring(
    useTransform(pointerY, (value) => value * -7),
    tilt,
  )

  useMotionValueEvent(x, 'change', (value) => {
    if (isLive) pull.set(Math.min(1, Math.abs(value) / 160))
  })

  useLayoutEffect(() => {
    if (isTop) {
      if (isStill) {
        depth.set(0)
        return
      }
      const rising = animate(depth, 0, { type: 'spring', stiffness: 210, damping: 22 })
      return () => rising.stop()
    }
    depth.set(1)
    return pull.on('change', (value) => depth.set(1 - value * 0.9))
  }, [isTop, isStill, depth, pull])

  const follow = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse' || isStill) return
    const box = event.currentTarget.getBoundingClientRect()
    pointerX.set(((event.clientX - box.left) / box.width) * 2 - 1)
    pointerY.set(((event.clientY - box.top) / box.height) * 2 - 1)
  }
  const settle = () => {
    pointerX.set(0)
    pointerY.set(0)
  }

  const release = (_: unknown, { offset, velocity }: PanInfo) => {
    const landing = offset.x + velocity.x * 0.16
    if (Math.abs(landing) > THROW_DISTANCE) onAction(landing > 0 ? 'key' : 'pass')
  }

  const area = bestArea(person, mine, areas)

  return (
    <motion.div
      inert={!isLive}
      data-top={isLive || undefined}
      className="absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing"
      style={{ x, rotate, zIndex: isPresent ? (isTop ? 2 : 1) : 3 }}
      variants={place}
      initial={false}
      animate="here"
      exit="gone"
      drag={isLive ? 'x' : false}
      dragSnapToOrigin
      dragMomentum={false}
      onDragEnd={release}
      onPointerMove={follow}
      onPointerLeave={settle}
    >
      <motion.div
        className="h-full will-change-transform"
        style={{ scale, y, opacity, rotate: lean, rotateX, rotateY, transformPerspective: 1100 }}
      >
        <CardFace
          className="h-full"
          photoClassName="min-h-0 flex-1"
          photo={<PersonPhoto person={person} />}
          overlay={
            <>
              {person.is_demo && (
                <span className="bg-night absolute top-3.5 left-3 rounded-full px-3 py-1.5 text-[14px] leading-tight font-bold">
                  Sample
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  if (Math.abs(x.get()) < 6) onWhy()
                }}
                aria-label={`${person.score}% match. See why`}
                className="bg-good text-good-ink absolute top-3 right-3 flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full py-1.5 pr-3 pl-2 text-[15px] leading-tight font-bold"
              >
                <Icon name="check" className="size-5 rounded-full bg-[#1f9d3a] p-[3px] text-white" />
                {person.score}% Match
              </button>
              {person.sent_super && (
                <span className="text-ink absolute inset-x-3 bottom-3 grid gap-1 rounded-2xl bg-white/95 px-3.5 py-2.5 text-left text-[14.5px] leading-snug font-semibold">
                  <span className="text-brand-deep flex items-center gap-1.5 font-bold">
                    <Icon name="star" className="size-4" />
                    {person.first_name} sent you a super key
                  </span>
                  {person.super_note && <span className="break-words">“{person.super_note}”</span>}
                </span>
              )}
              <motion.span
                style={{ opacity: yes }}
                className="bg-brand absolute top-16 left-4 grid size-[74px] place-items-center rounded-full text-white"
              >
                <Icon name="key" className="size-10" />
              </motion.span>
              <motion.span
                style={{ opacity: no }}
                className="absolute top-16 right-4 grid size-[74px] place-items-center rounded-full bg-white text-[#4b4b58]"
              >
                <Icon name="x" className="size-9" />
              </motion.span>
            </>
          }
          title={`${person.first_name}, ${person.age}`}
          work={workLine(person)}
          chips={[
            ['wallet', shortBudget(person.budget_min, person.budget_max)],
            ...(area ? [['pin', area] as ['pin', string]] : []),
            ...(person.flat_status === 'have' ? [['home', 'Has a flat'] as ['home', string]] : []),
          ]}
          bio={person.bio}
        />
      </motion.div>
    </motion.div>
  )
}

type Props = Pick<CardProps, 'mine' | 'areas' | 'onWhy'> & {
  people: Person[]
  lastAction: Action
  onAction: (person: Person, action: Action) => void
}

export function Deck({ people, lastAction, onAction, ...rest }: Props) {
  const pull = useMotionValue(0)
  const top = people[0]?.id

  // Runs after the new top card has stopped listening, so it doesn't drop back.
  useEffect(() => pull.set(0), [top, pull])

  return (
    <motion.div
      className="absolute inset-0 mx-auto max-h-[540px] w-[min(332px,84vw)]"
      initial={{ y: 60, scale: 0.88, rotate: -5, opacity: 0 }}
      animate={{ y: 0, scale: 1, rotate: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 81, damping: 13 }}
    >
      <AnimatePresence custom={lastAction}>
        {people
          .slice(0, 2)
          .reverse()
          .map((person) => (
            <DeckCard
              key={person.id}
              person={person}
              isTop={person.id === top}
              pull={pull}
              onAction={(action) => onAction(person, action)}
              {...rest}
            />
          ))}
      </AnimatePresence>
    </motion.div>
  )
}
