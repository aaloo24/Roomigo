import { motion } from 'framer-motion'
import { Icon } from '../../components/icon'
import { bouncy } from '../../lib/motion'
import { useSavedIds, useSetSaved } from './queries'

type Props = {
  person: { id: string; first_name: string }
  onMessage: (message: string) => void
  /** True while the card is being dragged, when letting go is not a tap. */
  isBlocked?: () => boolean
}

export function SaveButton({ person, onMessage, isBlocked }: Props) {
  const ids = useSavedIds()
  const setSaved = useSetSaved(onMessage)
  const isSaved = !!ids.data?.includes(person.id)
  return (
    <button
      type="button"
      disabled={!ids.data || setSaved.isPending}
      aria-pressed={isSaved}
      aria-label={`Save ${person.first_name}`}
      onClick={() => {
        if (!isBlocked?.()) setSaved.mutate({ id: person.id, name: person.first_name, save: !isSaved })
      }}
      className="btn text-brand grid size-[50px] cursor-pointer place-items-center rounded-full bg-white shadow-[0_8px_20px_-8px_rgba(140,70,30,.55)]"
    >
      <motion.span
        key={String(isSaved)}
        initial={isSaved ? { scale: 0.4, rotate: -20 } : false}
        animate={{ scale: 1, rotate: 0 }}
        transition={bouncy}
      >
        <Icon name={isSaved ? 'bookmarkFull' : 'bookmark'} className="size-[26px]" />
      </motion.span>
    </button>
  )
}
