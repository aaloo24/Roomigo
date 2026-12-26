// Pictures whose rights are not cleared live only on the developer's computer (the folder is git-ignored).
// Without them this is empty, and the page shows 3D keys and initials instead.
const files = import.meta.glob<string>('../../assets/local-art/*.{webp,png}', {
  eager: true,
  query: '?url',
  import: 'default',
})

export const localArt = (name: string): string | undefined => files[`../../assets/local-art/${name}`]

const picture = localArt('hero.webp')
const depth = localArt('hero_depth.png')

export const heroArt = picture && depth ? { picture, depth, still: localArt('herostill.webp') ?? picture } : undefined
