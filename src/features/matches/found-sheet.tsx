import { useState, type FormEvent } from 'react'
import { buttonStyles } from '../../components/button-styles'
import { Choice, ChoiceGroup } from '../../components/form'
import { Icon } from '../../components/icon'
import { Sheet } from '../../components/sheet'
import { useMatches, useSetFound } from './queries'

const SOMEONE_ELSE = 'else'

/** "I found my roommate". Hides the person from discovery until they look again. */
export function FoundSheet({ matchId, onClose }: { matchId?: string; onClose: () => void }) {
  const matches = useMatches().data ?? []
  const setFound = useSetFound()
  const [isMissing, setIsMissing] = useState(false)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const who = new FormData(event.currentTarget).get('who') as string | null
    setIsMissing(!who)
    if (who) setFound.mutate({ matchId: who === SOMEONE_ELSE ? undefined : who })
  }

  if (setFound.isSuccess) {
    return (
      <Sheet title="Congratulations!" onClose={onClose}>
        <div className="grid justify-items-center gap-5 text-center">
          <span className="text-brand grid size-24 place-items-center rounded-full bg-white">
            <Icon name="key" className="size-12 rotate-[24deg]" />
          </span>
          <p>
            Here’s to your new home. You’re now hidden from discovery, and your chats stay open. If plans change, choose
            “Look again” on your profile.
          </p>
          <button type="button" onClick={onClose} className={buttonStyles()}>
            Done
          </button>
        </div>
      </Sheet>
    )
  }

  return (
    <Sheet title="Found your roommate?" onClose={onClose}>
      <form onSubmit={submit} className="grid gap-5">
        <ChoiceGroup name="who" label="Who is it?" error={isMissing ? 'Choose one.' : undefined}>
          {matches.map((match) => (
            <Choice
              key={match.match_id}
              name="who"
              value={match.match_id}
              label={match.first_name}
              defaultChecked={match.match_id === matchId}
            />
          ))}
          <Choice name="who" value={SOMEONE_ELSE} label="Someone from outside" />
        </ChoiceGroup>
        <p>
          We’ll hide you from discovery, so nobody new writes to you. Your matches see that you found a roommate, but
          not who. You can start looking again at any time.
        </p>
        {setFound.isError && (
          <p role="alert" className="font-semibold text-[#b91c1c]">
            That didn’t work. Check your internet connection and try again.
          </p>
        )}
        <button type="submit" disabled={setFound.isPending} className={buttonStyles()}>
          <Icon name="home" />I found my roommate
        </button>
      </form>
    </Sheet>
  )
}
