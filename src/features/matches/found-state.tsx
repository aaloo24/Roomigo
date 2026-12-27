import { buttonStyles } from '../../components/button-styles'
import { Empty } from '../../components/empty'
import { useSetFound } from './queries'

/** In place of people and rooms, while someone has found their roommate. */
export function FoundState() {
  const setFound = useSetFound()
  return (
    <Empty
      title="You found your roommate"
      text="Congratulations! You’re hidden from discovery, and your chats stay open. Plans changed? You can start again at any time."
    >
      <button
        type="button"
        disabled={setFound.isPending}
        onClick={() => setFound.mutate('again')}
        className={buttonStyles()}
      >
        Look again
      </button>
      {setFound.isError && (
        <p role="alert" className="font-semibold text-[#b91c1c]">
          That didn’t work. Check your internet connection and try again.
        </p>
      )}
    </Empty>
  )
}
