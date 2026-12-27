import { motion } from 'framer-motion'
import { Icon } from '../../components/icon'
import { bouncy } from '../../lib/motion'

type Props = { step: number; total: number; label: string; unit?: string; name?: string }

/** A key that slides towards a door as the steps get done. */
export function KeyProgress({ step, total, label, unit = 'Step', name = 'Profile setup' }: Props) {
  const position = `${((step - 1) / total) * 100}%`
  return (
    <div>
      <p className="mb-3 flex justify-between text-[15px] font-bold">
        <span>
          {unit} {step} of {total}
        </span>
        <span className="text-soft">{label}</span>
      </p>
      <div
        role="progressbar"
        aria-label={name}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={step}
        className="relative mr-10 ml-5 h-2.5 rounded-full bg-[#f8dccd]"
      >
        <motion.span
          className="bg-brand absolute inset-y-0 left-0 rounded-full"
          initial={false}
          animate={{ width: position }}
          transition={bouncy}
        />
        <motion.span
          className="bg-brand absolute top-1/2 -mt-5 -ml-5 grid size-10 place-items-center rounded-full text-white shadow-[0_8px_18px_-6px_rgba(254,92,6,.8)]"
          initial={false}
          animate={{ left: position, rotate: (step - 1) * 90 }}
          transition={bouncy}
        >
          <Icon name="key" className="size-6" />
        </motion.span>
        <span className="text-brand absolute top-1/2 -right-10 -mt-4 grid size-8 place-items-center">
          <Icon name="home" className="size-8" />
        </span>
      </div>
    </div>
  )
}
