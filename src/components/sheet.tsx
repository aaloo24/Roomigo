import { motion } from 'framer-motion'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { soft } from '../lib/motion'
import { Icon } from './icon'

/** A panel over the page: from the bottom on phones, in the middle on larger screens. Escape and a tap outside close it. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className="text-ink m-0 mt-auto max-h-none w-full max-w-none bg-transparent backdrop:bg-[#1a1416]/55 sm:m-auto sm:w-[min(520px,calc(100%-40px))]"
    >
      <motion.div
        initial={{ y: 160, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ ...soft, stiffness: 260, damping: 28 }}
        className="max-h-[88dvh] overflow-y-auto overscroll-contain rounded-t-[34px] bg-[#fffaf8] p-6 pb-[max(24px,env(safe-area-inset-bottom))] sm:rounded-[34px] sm:p-8"
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 id={titleId} className="text-2xl">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="btn -mr-2 grid size-11 flex-none cursor-pointer place-items-center rounded-full bg-white"
          >
            <Icon name="x" className="size-5" />
          </button>
        </div>
        {children}
      </motion.div>
    </dialog>
  )
}
