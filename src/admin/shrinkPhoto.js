// Makes vehicle photos smaller in the browser before they are uploaded.
// The live server (Vercel) accepts at most 4.5 MB per request, so all photos of one save must fit in that.
// Photos still look sharp: at least 1600 px on the long side unless that does not fit.

const BUDGET = 4 * 1024 * 1024 // leave room for the form fields
const STEPS = [
  { side: 1600, quality: 0.82 },
  { side: 1280, quality: 0.74 },
  { side: 1024, quality: 0.66 },
]

async function shrink(file, { side, quality }) {
  if (file.size < 300 * 1024 && side === STEPS[0].side) return file // already small
  let bitmap
  try { bitmap = await createImageBitmap(file) } catch { return file }
  const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff' // transparent PNGs get a white background
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close?.()
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
  if (!blob || blob.size >= file.size) return file
  return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' })
}

/** Returns smaller copies of the photos, together under the upload limit when possible. */
export async function shrinkPhotos(files) {
  let out = files
  for (const step of STEPS) {
    out = await Promise.all(files.map((f) => shrink(f, step)))
    if (out.reduce((n, f) => n + f.size, 0) <= BUDGET) break
  }
  return out
}
