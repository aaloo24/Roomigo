import { contactEmail } from '../config/contact'

/** The address people can write to, or nothing while none is set (VITE_CONTACT_EMAIL). */
export function Contact({ before, after = '.' }: { before: string; after?: string }) {
  return contactEmail ? (
    <>
      {before}{' '}
      <a href={`mailto:${contactEmail}`} className="font-bold break-words underline">
        {contactEmail}
      </a>
      {after}
    </>
  ) : null
}
