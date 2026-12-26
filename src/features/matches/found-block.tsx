import { useState } from 'react'
import { buttonStyles } from '../../components/button-styles'
import { showDate, todayInIndia } from '../../lib/dates'
import { FoundSheet } from './found-sheet'
import { useFound, useSetFound } from './queries'

/** On the profile page: says whether this person is still looking, and changes it. */
export function FoundBlock() {
  const found = useFound()
  const setFound = useSetFound()
  const [isOpen, setIsOpen] = useState(false)
  if (found.data === undefined) return null
  return (
    <section
      aria-labelledby="found-title"
      className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] bg-[#feeace] p-6 sm:p-7"
    >
      <div className="min-w-[14em] flex-1">
        <h2 id="found-title" className="mb-1 text-xl">
          {found.data ? 'You found your roommate' : 'Found your roommate?'}
        </h2>
        <p>
          {found.data
            ? `Hidden from discovery since ${showDate(todayInIndia(new Date(found.data)))}.`
            : 'Tell us, and nobody new will write to you.'}
        </p>
        {setFound.isError && (
          <p role="alert" className="mt-1 font-semibold text-[#b91c1c]">
            That didn’t work. Try again.
          </p>
        )}
      </div>
      {found.data ? (
        <button
          type="button"
          disabled={setFound.isPending}
          onClick={() => setFound.mutate('again')}
          className={buttonStyles({ tone: 'plain' })}
        >
          Look again
        </button>
      ) : (
        <button type="button" onClick={() => setIsOpen(true)} className={buttonStyles({ tone: 'plain' })}>
          I found my roommate
        </button>
      )}
      {isOpen && <FoundSheet onClose={() => setIsOpen(false)} />}
    </section>
  )
}
