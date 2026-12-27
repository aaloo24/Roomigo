import { useMutation } from '@tanstack/react-query'
import { signOut } from './auth-api'

export function SignOutButton() {
  const leave = useMutation({
    mutationFn: signOut,
    onError: (error) => console.error('Could not sign out', error),
  })
  return (
    <button
      type="button"
      onClick={() => leave.mutate()}
      disabled={leave.isPending}
      className="hover:text-brand-deep cursor-pointer rounded-xl px-3.5 py-2.5 font-bold whitespace-nowrap"
    >
      {leave.isError ? 'Try signing out again' : 'Sign out'}
    </button>
  )
}
