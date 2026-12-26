import type { Details } from '../discover/api'

/** The blue tick beside a name. It means one thing only: they confirmed a college or work email. */
export function VerifiedMark({ kind }: { kind: string | null }) {
  if (!kind) return null
  return (
    <svg
      viewBox="0 0 24 24"
      role="img"
      aria-label={kind === 'college' ? 'College email confirmed' : 'Work email confirmed'}
      className="inline-block size-[.85em] min-h-4 min-w-4 flex-none align-[-.08em]"
    >
      <path
        fill="#1a73e8"
        d="m12 1.500 2.900 2.100 3.600 0 1.100 3.400 2.900 2.100L21.400 12.500l1.100 3.400-2.900 2.100-1.100 3.400h-3.600L12 23.500l-2.900-2.100H5.500L4.400 18l-2.900-2.100 1.100-3.400L1.500 9.100 4.400 7l1.100-3.400h3.600z"
      />
      <path d="m7.700 12.600 3 3 5.700-6.300" fill="none" stroke="#fff" strokeWidth="2.400" strokeLinecap="round" />
    </svg>
  )
}

export function VerifiedLine({ person }: { person: Pick<Details, 'verified_kind' | 'verified_domain'> }) {
  if (!person.verified_kind) return null
  return (
    <p className="-mt-2 text-center text-[15px] font-semibold break-words">
      <span aria-hidden="true" className="mr-1.5 text-xl leading-none">
        <VerifiedMark kind={person.verified_kind} />
      </span>
      Confirmed a {person.verified_kind} email at {person.verified_domain}
    </p>
  )
}
