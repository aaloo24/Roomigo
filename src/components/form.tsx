import type { ComponentProps, ReactNode } from 'react'

const inputStyles =
  'h-14 w-full rounded-2xl border-[1.5px] border-[#ecd8cc] bg-white px-4 text-[17px] text-ink aria-invalid:border-[#c81e1e]'

function Hint({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="text-soft text-[15px]">
      {children}
    </p>
  )
}

export function FieldError({ id, children }: { id?: string; children?: ReactNode }) {
  return children ? (
    <p id={id} className="text-[15px] font-semibold text-[#b91c1c]">
      {children}
    </p>
  ) : null
}

type FieldProps = { label: string; hint?: ReactNode; error?: string; prefix?: string }

const described = (name: string, hint: unknown, error: unknown) =>
  [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(' ') || undefined

export function TextField({
  label,
  hint,
  error,
  prefix,
  name,
  className = '',
  ...input
}: FieldProps & ComponentProps<'input'> & { name: string }) {
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={name} className="font-bold">
        {label}
      </label>
      <span className="relative block">
        {prefix && (
          <span aria-hidden="true" className="absolute inset-y-0 left-4 grid place-items-center font-bold">
            {prefix}
          </span>
        )}
        <input
          {...input}
          id={name}
          name={name}
          aria-invalid={!!error}
          aria-describedby={described(name, hint, error)}
          className={`${inputStyles} ${prefix ? 'pl-9' : ''} ${className}`}
        />
      </span>
      {hint && <Hint id={`${name}-hint`}>{hint}</Hint>}
      <FieldError id={`${name}-error`}>{error}</FieldError>
    </div>
  )
}

export function TextArea({
  label,
  hint,
  error,
  name,
  ...input
}: FieldProps & ComponentProps<'textarea'> & { name: string }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={name} className="font-bold">
        {label}
      </label>
      <textarea
        {...input}
        id={name}
        name={name}
        aria-invalid={!!error}
        aria-describedby={described(name, hint, error)}
        className={`${inputStyles} h-auto min-h-28 py-3`}
      />
      {hint && <Hint id={`${name}-hint`}>{hint}</Hint>}
      <FieldError id={`${name}-error`}>{error}</FieldError>
    </div>
  )
}

export function ChoiceGroup({
  name,
  label,
  hint,
  error,
  children,
}: FieldProps & { name: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0" aria-describedby={described(name, hint, error)}>
      <legend className="mb-1.5 font-bold">{label}</legend>
      <div className="grid gap-2">
        {hint && <Hint id={`${name}-hint`}>{hint}</Hint>}
        <div className="flex flex-wrap gap-2">{children}</div>
        <FieldError id={`${name}-error`}>{error}</FieldError>
      </div>
    </fieldset>
  )
}

/** One option of a ChoiceGroup: a real radio button or checkbox that looks like a chip. */
export function Choice({ label, type = 'radio', ...input }: { label: string } & ComponentProps<'input'>) {
  return (
    <label className="btn has-checked:border-brand has-checked:bg-cream has-focus-visible:outline-ink relative flex min-h-12 cursor-pointer items-center rounded-2xl border-[1.5px] border-[#ecd8cc] bg-white px-4 font-semibold select-none has-checked:shadow-[inset_0_0_0_1px_var(--color-brand)] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-disabled:cursor-default has-disabled:opacity-45">
      <input {...input} type={type} className="absolute inset-0 cursor-pointer opacity-0" />
      {label}
    </label>
  )
}
