import type { FormEvent } from 'react'
import { buttonStyles } from '../../components/button-styles'
import { TextArea } from '../../components/form'
import { Icon } from '../../components/icon'
import { Sheet } from '../../components/sheet'

type Props = { name: string; onSend: (note: string) => void; onClose: () => void }

export function SuperSheet({ name, onSend, onClose }: Props) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onSend((new FormData(event.currentTarget).get('note') as string).trim())
  }
  return (
    <Sheet title={`Send ${name} a super key`} onClose={onClose}>
      <form onSubmit={submit} className="grid gap-5">
        <p>
          You come first in their deck, and they can see that you like their profile. You have one super key a day, so
          pick someone special.
        </p>
        <TextArea
          label="Add a note (optional)"
          name="note"
          maxLength={140}
          hint="Up to 140 characters. Don’t share your phone number or address yet."
        />
        <button type="submit" className={buttonStyles()}>
          <Icon name="star" />
          Send super key
        </button>
      </form>
    </Sheet>
  )
}
