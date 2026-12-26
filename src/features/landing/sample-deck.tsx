import { AnimatePresence, motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion'
import { useState } from 'react'
import { Icon } from '../../components/icon'
import { site } from '../../config/site'
import { localArt } from './local-art'

// Made-up people for the demo. The page labels them as samples.
const samples = [
  {
    id: 'shweta',
    name: 'Shweta',
    age: 21,
    work: 'Software Engineer',
    budget: '₹18k-20k',
    distance: '2 km',
    match: 92,
    bio: 'Love to travel, good food and great conversations!',
  },
  {
    id: 'rohit',
    name: 'Rohit',
    age: 21,
    work: 'Student',
    budget: '₹12k-15k',
    distance: '3 km',
    match: 98,
    bio: 'Love to travel, good food and meaningful conversations!',
  },
] as const

type Sample = (typeof samples)[number]
type Direction = 1 | -1

const THROW_DISTANCE = 115

const place = {
  back: { scale: 0.92, y: 16, opacity: 0.6 },
  front: { scale: 1, y: 0, opacity: 1 },
  gone: (direction: Direction) => ({
    x: direction * 760,
    y: 60,
    opacity: 0,
    transition: { type: 'spring' as const, stiffness: 60, damping: 16, opacity: { delay: 0.25, duration: 0.2 } },
  }),
}

function Photo({ person }: { person: Sample }) {
  const background = localArt(`${person.id}_bg.webp`)
  const cutout = localArt(`${person.id}_cut.webp`)
  if (!background || !cutout) {
    return (
      <span className="grid size-full place-items-center bg-[linear-gradient(150deg,#fdcfae,#fb9a63)] text-[120px] font-extrabold text-white">
        {person.name[0]}
      </span>
    )
  }
  return [background, cutout].map((src) => (
    <img
      key={src}
      src={src}
      alt=""
      loading="lazy"
      draggable={false}
      className="absolute inset-0 size-full object-cover object-[50%_20%]"
    />
  ))
}

function SampleCard({ person, isTop, onThrow }: { person: Sample; isTop: boolean; onThrow: (d: Direction) => void }) {
  const x = useMotionValue(0)
  const rotate = useTransform(x, (value) => 4.4 + value * 0.045)
  const yes = useTransform(x, [20, 120], [0, 1])
  const no = useTransform(x, [-20, -120], [0, 1])

  const release = (_: unknown, { offset, velocity }: PanInfo) => {
    const landing = offset.x + velocity.x * 0.16
    if (Math.abs(landing) > THROW_DISTANCE) onThrow(landing > 0 ? 1 : -1)
  }

  return (
    <motion.article
      aria-hidden={!isTop}
      className="absolute inset-0 flex cursor-grab touch-pan-y flex-col rounded-[30px] bg-white p-2 shadow-[0_26px_44px_-22px_rgba(120,60,30,.45),0_4px_14px_-6px_rgba(120,60,30,.16)] select-none active:cursor-grabbing"
      style={{ x, rotate, zIndex: isTop ? 2 : 1 }}
      variants={place}
      initial="back"
      animate={isTop ? 'front' : 'back'}
      exit="gone"
      transition={{ type: 'spring', stiffness: 210, damping: 19 }}
      drag={isTop ? 'x' : false}
      dragSnapToOrigin
      dragMomentum={false}
      onDragEnd={release}
    >
      <div className="relative flex-1 overflow-hidden rounded-[23px_23px_4px_4px]">
        <Photo person={person} />
        <span className="bg-good text-good-ink absolute top-3.5 right-3 flex items-center gap-1.5 rounded-full py-1.5 pr-3 pl-2 text-[15px] font-bold">
          <Icon name="check" className="size-5 rounded-full bg-[#1f9d3a] p-[3px] text-white" />
          {person.match}% Match
        </span>
        <motion.span
          style={{ opacity: yes }}
          className="bg-brand absolute top-5 left-4 grid size-[74px] place-items-center rounded-full text-white"
        >
          <Icon name="key" className="size-10" />
        </motion.span>
        <motion.span
          style={{ opacity: no }}
          className="absolute top-16 right-4 grid size-[74px] place-items-center rounded-full bg-white text-[#4b4b58]"
        >
          <Icon name="x" className="size-9" />
        </motion.span>
      </div>
      <div className="px-3 pt-3 pb-2.5 text-left">
        <h3 className="text-[25px]">
          {person.name}, {person.age}
        </h3>
        <p className="mt-1 mb-2 text-[14.5px] font-semibold text-[#33303a]">
          {person.work} | {site.launchCity}
        </p>
        <p className="flex gap-2 text-sm font-semibold">
          {(
            [
              ['wallet', person.budget],
              ['pin', person.distance],
            ] as const
          ).map(([icon, text]) => (
            <span key={icon} className="inline-flex items-center gap-1.5 rounded-[11px] bg-[#f7efec] px-2.5 py-1.5">
              <Icon name={icon} className="size-4" />
              {text}
            </span>
          ))}
        </p>
        <p className="mt-2.5 text-[14.5px] leading-snug">{person.bio}</p>
      </div>
    </motion.article>
  )
}

export function SampleDeck() {
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState<Direction>(1)
  const [message, setMessage] = useState('Drag the card, or use the buttons.')
  const person = samples[index % samples.length]!

  const throwCard = (next: Direction) => {
    setDirection(next)
    setIndex(index + 1)
    setMessage(
      next === 1
        ? `You sent ${person.name} a key. If they send one back, it’s a match and chat opens.`
        : `You skipped ${person.name}. They are never told.`,
    )
  }

  return (
    <div className="mx-auto w-[min(326px,78vw)]">
      <p className="text-good-ink bg-good mx-auto mb-5 w-fit rounded-full px-4 py-1.5 text-sm font-bold">
        Sample profiles, not real people
      </p>
      <div className="relative h-[480px]">
        <AnimatePresence custom={direction} initial={false}>
          {[index + 1, index].map((n) => (
            <SampleCard key={n} person={samples[n % samples.length]!} isTop={n === index} onThrow={throwCard} />
          ))}
        </AnimatePresence>
      </div>
      <div className="mt-8 flex justify-center gap-4">
        <button
          type="button"
          onClick={() => throwCard(-1)}
          aria-label={`Skip ${person.name}`}
          className="btn grid size-[62px] cursor-pointer place-items-center rounded-full bg-white text-[#4b4b58] shadow-[0_12px_24px_-10px_rgba(140,70,30,.35)]"
        >
          <Icon name="x" className="size-7" />
        </button>
        <button
          type="button"
          onClick={() => throwCard(1)}
          aria-label={`Send ${person.name} a key`}
          className="btn bg-brand grid size-[62px] cursor-pointer place-items-center rounded-full text-white shadow-[0_14px_26px_-8px_rgba(254,92,6,.7)]"
        >
          <Icon name="key" className="size-9" />
        </button>
      </div>
      <p role="status" className="mx-auto mt-4 min-h-12 text-center text-[15px] font-semibold">
        {message}
      </p>
    </div>
  )
}
