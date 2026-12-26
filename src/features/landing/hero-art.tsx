import { motion, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../components/icon'
import { soft } from '../../lib/motion'
import type { HeroScene } from './hero-scene'
import { heroArt } from './local-art'

export function HeroArt() {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const scene = useRef<HeroScene>(undefined)
  const [live, setLive] = useState(false)
  const [use3d, setUse3d] = useState(true)
  const reducedMotion = useReducedMotion()
  const show3d = use3d && !reducedMotion

  useEffect(() => {
    if (!show3d || !box.current || !canvas.current) return
    const element = box.current
    const target = canvas.current
    let cancelled = false

    const visibility = new IntersectionObserver(([entry]) => scene.current?.setRunning(!!entry?.isIntersecting))
    const start = async () => {
      try {
        const { createHeroScene } = await import('./hero-scene')
        if (cancelled) return
        const created = await createHeroScene(target, { art: heroArt, onTooSlow: () => setUse3d(false) })
        if (cancelled) return created.dispose()
        scene.current = created
        visibility.observe(element)
        setLive(true)
      } catch (error) {
        console.warn('Live 3D is not available here, showing the still picture instead.', error)
        if (!cancelled) setUse3d(false)
      }
    }
    void start()

    const look = (event: PointerEvent) => {
      const { left, top, width, height } = element.getBoundingClientRect()
      const clamp = (n: number) => Math.max(-1, Math.min(1, n))
      scene.current?.look(
        clamp((event.clientX - left - width / 2) / (window.innerWidth / 2)),
        clamp((event.clientY - top - height / 2) / (window.innerHeight * 0.6)),
      )
    }
    const rest = () => scene.current?.look(0, 0)
    window.addEventListener('pointermove', look, { passive: true })
    document.documentElement.addEventListener('pointerleave', rest)
    return () => {
      cancelled = true
      visibility.disconnect()
      window.removeEventListener('pointermove', look)
      document.documentElement.removeEventListener('pointerleave', rest)
      scene.current?.dispose()
      scene.current = undefined
      setLive(false)
    }
  }, [show3d])

  return (
    <motion.div
      ref={box}
      className={`art ${live ? 'live' : ''}`}
      initial={{ opacity: 0, y: 40, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ ...soft, delay: 0.12 }}
      onClick={() => scene.current?.spin()}
    >
      {[1, 2, 3].map((n) => (
        <motion.i
          key={n}
          className={`blob blob-${n}`}
          initial={{ scale: 0.4 }}
          animate={{ scale: 1 }}
          transition={{ ...soft, delay: 0.1 + n * 0.1 }}
        />
      ))}
      <svg className="rays" viewBox="0 0 60 50" aria-hidden="true">
        <path d="M8 5v22M44 14 26 34M56 38 34 46" fill="none" stroke="#fe5c06" strokeWidth="6" strokeLinecap="round" />
      </svg>
      {heroArt ? (
        <img
          className="still"
          src={show3d ? heroArt.picture : heroArt.still}
          width={1272}
          height={1140}
          alt="Two students with backpacks, one giving a thumbs up"
        />
      ) : (
        <div className="still grid place-items-center">
          <Icon name="key" className="text-brand size-[62%] rotate-12" />
        </div>
      )}
      {show3d && <canvas ref={canvas} aria-hidden="true" />}
      <svg className="wave" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="wave-fade">
            <stop stopColor="#feeae0" stopOpacity="0" />
            <stop offset=".22" stopColor="#feeae0" />
          </linearGradient>
        </defs>
        <path fill="url(#wave-fade)" d="M0 262C300 268 520 262 660 252 790 240 800 90 1000 96V300H0z" />
      </svg>
    </motion.div>
  )
}
