import { largestFontSize, largestFontSizeThatFits } from './fontSize'
import { maxImageBase64Length } from './types'

const pngDataUrlPrefix = 'data:image/png;base64,'
// The first eight bytes of every PNG file, in base64.
const pngFileHeaderBase64 = 'iVBORw0KGgo'

/** The base64 PNG inside a canvas data URL, without the prefix, or null if it is not a PNG or is over the contract limit. */
export function pngBase64FromDataUrl(dataUrl: string): string | null {
  if (!dataUrl.startsWith(pngDataUrlPrefix)) return null

  const pngBase64 = dataUrl.slice(pngDataUrlPrefix.length)
  if (!pngBase64.startsWith(pngFileHeaderBase64) || pngBase64.length > maxImageBase64Length) return null

  return pngBase64
}

// Typed signatures are rendered at a fixed size so every one looks alike on a timesheet.
const typedImageWidth = 640
const typedImageHeight = 160
const typedImageSidePadding = 16
const typedImageBaselineFromBottom = 16

// The preview works in CSS pixels; the image has twice the pixels to stay sharp.
const typedImagePixelsPerCssPixel = 2

/** Draws the typed name and returns it as base64 PNG, or null if the result is not a valid PNG. Same font size as the preview. */
export async function renderTypedNameAsPngBase64(text: string, fontFamily: string): Promise<string | null> {
  await document.fonts.load(`${largestFontSize}px ${fontFamily}`, text)

  const fontCanvas = document.createElement('canvas')
  fontCanvas.width = typedImageWidth
  fontCanvas.height = typedImageHeight
  const fontCtx = fontCanvas.getContext('2d')
  if (!fontCtx) throw new Error('Canvas is not available')

  const availableTextWidth = (typedImageWidth - 2 * typedImageSidePadding) / typedImagePixelsPerCssPixel
  const fontSize = largestFontSizeThatFits(text, fontFamily, availableTextWidth)

  fontCtx.scale(typedImagePixelsPerCssPixel, typedImagePixelsPerCssPixel)
  fontCtx.font = `${fontSize}px ${fontFamily}`
  fontCtx.fillStyle = '#000'
  fontCtx.textBaseline = 'alphabetic'
  fontCtx.fillText(
    text,
    typedImageSidePadding / typedImagePixelsPerCssPixel,
    typedImageHeight / typedImagePixelsPerCssPixel - typedImageBaselineFromBottom,
  )

  return pngBase64FromDataUrl(fontCanvas.toDataURL('image/png'))
}
