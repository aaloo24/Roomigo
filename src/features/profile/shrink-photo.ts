const LONGEST_SIDE = 1280
const MAX_BYTES = 1_000_000 // the storage bucket refuses anything over 1 MB

/**
 * Redraws the picture as a smaller JPEG. Redrawing also drops everything hidden in the file,
 * including the place where the photo was taken.
 */
export async function shrinkPhoto(file: Blob): Promise<Blob> {
  const picture = await createImageBitmap(file) // turns it the right way up
  const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(picture.width * scale)
  canvas.height = Math.round(picture.height * scale)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser can’t draw pictures')
  context.fillStyle = '#fff' // JPEG has no transparency
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(picture, 0, 0, canvas.width, canvas.height)
  picture.close()

  for (const quality of [0.85, 0.7, 0.5]) {
    const result = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', quality))
    if (result && result.size <= MAX_BYTES) return result
  }
  throw new Error('The picture is still too large')
}
