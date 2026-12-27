import type { FormEvent } from 'react'
import { buttonStyles } from '../../components/button-styles'
import { Failed } from '../../components/failed'
import { TextArea } from '../../components/form'
import { Icon } from '../../components/icon'
import { Sheet } from '../../components/sheet'
import { loadMatchScene } from '../matches/load-match-scene'
import type { Room } from './api'
import { useAskAboutRoom } from './queries'

type Props = { room: Room; onClose: () => void; onMatch: () => void; onMessage: (message: string) => void }

export function AskSheet({ room, onClose, onMatch, onMessage }: Props) {
  const name = room.owner_name
  const ask = useAskAboutRoom(room, (answer) => {
    onClose()
    if (answer === 'matched') onMatch()
    else {
      onMessage(
        {
          sent: `Sent. If ${name} says yes, you match and can chat.`,
          already: `You already asked. If ${name} says yes, you match and can chat.`,
          unavailable: 'This isn’t available any more.',
          limit: 'That’s enough for today. You can ask about more rooms tomorrow.',
        }[answer],
      )
    }
  })
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    // In case this makes a match: the 3D loads while the answer is on its way.
    void loadMatchScene().catch(() => {})
    ask.mutate(new FormData(event.currentTarget).get('note') as string)
  }
  return (
    <Sheet title={room.kind === 'have' ? 'Ask about this room' : `Write to ${name}`} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-5">
        <p>{name} sees your profile and your note. If they say yes, you match and can chat.</p>
        <TextArea
          label="Add a note (optional)"
          name="note"
          maxLength={300}
          placeholder={
            room.kind === 'have'
              ? 'Hi! I study nearby and would love to see it this weekend.'
              : 'Hi! I have a room that could be right for you.'
          }
          hint="Up to 300 characters. Leave out phone numbers."
        />
        <Failed when={ask.isError} />
        <button type="submit" disabled={ask.isPending} className={buttonStyles()}>
          <Icon name="key" />
          {ask.isPending ? 'Sending…' : 'Send'}
        </button>
      </form>
    </Sheet>
  )
}
