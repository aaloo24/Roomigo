/** Under a button whose action didn't reach the server. */
export function Failed({ when }: { when: boolean }) {
  return when ? (
    <p role="alert" className="font-semibold text-[#b91c1c]">
      That didn’t work. Check your internet connection and try again.
    </p>
  ) : null
}
