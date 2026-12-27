import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { trackOnce } from '../../analytics/analytics'
import { buttonStyles } from '../../components/button-styles'
import { Icon } from '../../components/icon'
import { PersonPhoto, type Face } from '../profile/person-photo'
import { loadMatchScene } from './load-match-scene'
import './match-moment.css'
import type { MatchScene } from './match-scene'

const SHOW_ANYWAY_AFTER = 2500

type Props = { me: Face; person: Face; onClose: () => void }

/** Two keys meet, then both people appear. Under two seconds, and a tap skips the wait. */
export function MatchMoment({ me, person, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<MatchScene>(undefined)
  const isStill = useReducedMotion()
  const [has3d, setHas3d] = useState(!isStill)
  const [isOpen, setIsOpen] = useState(!!isStill)
  const navigate = useNavigate()

  useEffect(() => trackOnce(person.id, 'match_viewed', { sample: person.is_demo }), [person])

  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  useEffect(() => {
    if (!has3d) return
    let isGone = false
    const late = setTimeout(() => setIsOpen(true), SHOW_ANYWAY_AFTER)
    void loadMatchScene()
      .then(({ createMatchScene }) => {
        if (isGone) return
        scene.current = createMatchScene(canvas.current!, {
          onTouch: () => setIsOpen(true),
          onTooSlow: () => setHas3d(false),
        })
      })
      .catch((error: unknown) => {
        console.warn('Live 3D is not available here, showing still keys instead.', error)
        if (isGone) return
        setHas3d(false)
        setIsOpen(true)
      })
    return () => {
      isGone = true
      clearTimeout(late)
      scene.current?.dispose()
      scene.current = undefined
    }
  }, [has3d])

  return (
    <dialog
      ref={dialog}
      aria-label={`It’s a match with ${person.first_name}`}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={() => setIsOpen(true)}
      onPointerMove={(event) =>
        scene.current?.look((event.clientX / innerWidth) * 2 - 1, (event.clientY / innerHeight) * 2 - 1)
      }
      className="match-moment"
    >
      {has3d ? (
        <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
      ) : (
        <span aria-hidden="true" className="absolute inset-x-0 top-[9.5%] flex justify-center">
          <Icon name="key" className="text-brand -mr-6 size-[13dvh] rotate-[24deg]" />
          <Icon name="key" className="size-[13dvh] -rotate-[24deg] text-[#ffc468]" />
        </span>
      )}
      {isOpen && (
        <div className="relative mx-auto h-full max-w-[430px]">
          <motion.h2
            className="match-title"
            initial={{ clipPath: 'inset(-30% 100% -30% -5%)', y: 14, rotate: -7 }}
            animate={{ clipPath: 'inset(-30% -8% -30% -5%)', y: 0, rotate: -7 }}
            transition={{ duration: 0.8, ease: [0.4, 0.1, 0.2, 1] }}
          >
            It’s a Match!
          </motion.h2>
          <div className="absolute inset-x-0 top-[36%] flex h-[24.3%] justify-center">
            {[me, person].map((one, index) => {
              const side = index ? 1 : -1
              return (
                <motion.figure
                  key={one.id}
                  className={`relative aspect-[.87] h-full overflow-hidden rounded-[22px] border-[7px] border-white bg-white text-[11dvh] leading-none font-extrabold shadow-[0_24px_50px_-16px_rgba(0,0,0,.7)] ${index ? '-ml-[5px]' : 'z-1 -mr-[5px]'}`}
                  initial={{ x: side * 420, y: 60, rotate: side * 50, opacity: 0 }}
                  animate={{ x: 0, y: 0, rotate: side * 9, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 75, damping: 12, delay: 0.1 + index * 0.08 }}
                >
                  <PersonPhoto person={one} />
                </motion.figure>
              )
            })}
          </div>
          <motion.p
            className="absolute inset-x-6 top-[66%] text-center text-lg font-semibold"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 90, damping: 14, delay: 0.4 }}
          >
            You and {person.first_name} liked each other.
          </motion.p>
          <motion.div
            className="absolute inset-x-6 bottom-[5%] grid gap-3 sm:inset-x-9"
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 90, damping: 14, delay: 0.5 }}
          >
            <button
              type="button"
              autoFocus
              onClick={() => void navigate(`/chat/${person.id}`)}
              className={buttonStyles()}
            >
              <Icon name="chat" className="size-7" />
              Start Chat
            </button>
            <button type="button" onClick={onClose} className={buttonStyles({ tone: 'night' })}>
              Keep Discovering
            </button>
          </motion.div>
        </div>
      )}
    </dialog>
  )
}
