import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { buttonStyles } from '../../components/button-styles'
import { Failed } from '../../components/failed'
import { TextField } from '../../components/form'
import { Sheet } from '../../components/sheet'
import { useUser } from '../auth/session'
import { deleteAccount } from './api'

const WORD = 'DELETE'

export function DeleteSheet({ onClose }: { onClose: () => void }) {
  const { userId } = useUser()
  const navigate = useNavigate()
  const [typed, setTyped] = useState('')
  const remove = useMutation({
    mutationFn: () => deleteAccount(userId),
    // The next page signs out. Doing it on this screen would lead to the sign-in page.
    onSuccess: () => navigate('/goodbye', { replace: true, state: { signOut: true } }),
    onError: (error) => console.error('Could not delete the account', error),
  })
  return (
    <Sheet title="Delete your account?" onClose={onClose}>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          remove.mutate()
        }}
        className="grid gap-5"
      >
        <p>This deletes right away, and nobody can bring it back:</p>
        <ul className="-mt-2 grid list-disc gap-1.5 pl-5">
          <li>your profile, photo and answers</li>
          <li>your matches and chats, for the other person too</li>
          <li>your rooms, their photos and requests about them</li>
          <li>your saved people and rooms, keys, blocks and badge</li>
          <li>your place on the waitlist, if you used the same email</li>
        </ul>
        <p>Reports about safety stay for up to a year. If you only need a break, choose “I found my roommate”.</p>
        <TextField
          label={`Type ${WORD} to confirm`}
          name="confirm"
          autoComplete="off"
          autoCapitalize="characters"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
        <Failed when={remove.isError} />
        <button
          type="submit"
          disabled={typed.trim().toUpperCase() !== WORD || remove.isPending}
          className={buttonStyles({ className: '!bg-[#b91c1c] !shadow-none disabled:opacity-40' })}
        >
          {remove.isPending ? 'Deleting…' : 'Delete my account'}
        </button>
      </form>
    </Sheet>
  )
}
