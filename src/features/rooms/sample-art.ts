// Pictures for the sample people's rooms. All are CC0, listed in docs/PHOTO-CREDITS.md.
const files = import.meta.glob<string>('../../assets/sample-rooms/*.webp', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
})

/** "sample/bed-white" in the database is the file bed-white.webp here. */
export const sampleArt = (path: string): string | undefined =>
  path.startsWith('sample/') ? files[`../../assets/sample-rooms/${path.slice(7)}.webp`] : undefined
