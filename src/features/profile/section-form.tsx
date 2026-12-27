import { useQueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import type { FieldValues, UseFormReturn } from 'react-hook-form'
import { buttonStyles } from '../../components/button-styles'
import { FieldError } from '../../components/form'
import { Icon } from '../../components/icon'
import { useUser } from '../auth/session'
import type { MyProfile } from './api'
import { myProfileKey } from './queries'

/** Every section works the same in the first setup and when it is edited later. */
export type SectionProps = {
  data: MyProfile
  submitLabel: string
  onDone: () => void
  onBack?: () => void
}

type Props<In extends FieldValues, Out> = {
  form: UseFormReturn<In, unknown, Out>
  save: (values: Out) => Promise<void>
  children: ReactNode
} & Pick<SectionProps, 'submitLabel' | 'onDone' | 'onBack'>

export function SectionForm<In extends FieldValues, Out>({
  form,
  save,
  children,
  submitLabel,
  onDone,
  onBack,
}: Props<In, Out>) {
  const { userId } = useUser()
  const queryClient = useQueryClient()
  const { errors, isSubmitting } = form.formState

  const submit = form.handleSubmit(async (values) => {
    try {
      await save(values)
      await queryClient.invalidateQueries({ queryKey: myProfileKey(userId) })
      onDone()
    } catch (error) {
      console.error('Could not save this step', error)
      form.setError('root', { message: 'We couldn’t save that. Check your internet connection and try again.' })
    }
  })

  return (
    <form noValidate onSubmit={submit} className="grid gap-7">
      {children}
      <div className="grid gap-3">
        <div className="flex gap-3">
          {onBack && (
            <button type="button" onClick={onBack} aria-label="Back" className={buttonStyles({ tone: 'plain' })}>
              <Icon name="left" />
            </button>
          )}
          <button type="submit" disabled={isSubmitting} className={buttonStyles({ className: 'flex-1' })}>
            {isSubmitting ? 'Saving…' : submitLabel}
          </button>
        </div>
        <div role="alert" className="empty:hidden">
          <FieldError>{errors.root?.message}</FieldError>
        </div>
      </div>
    </form>
  )
}
