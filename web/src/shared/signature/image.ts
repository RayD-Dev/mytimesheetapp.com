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

// FR-20: typed signatures are rendered at a fixed size so every one looks alike on a timesheet.
const typedImageWidth = 640
const typedImageHeight = 160
const typedImageSidePadding = 16
const typedImageBaselineFromBottom = 16
// The preview works in CSS pixels; the image has twice the pixels to stay sharp.
const typedImagePixelsPerCssPixel = 2

function canvasContext2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas is not available')
  return context
}

export function measureTextWidth(text: string, fontFamily: string, fontSize: number): number {
  const context = canvasContext2d(document.createElement('canvas'))
  context.font = `${fontSize}px ${fontFamily}`
  return context.measureText(text).width
}

/** Draws the typed name and returns it as base64 PNG, or null if the result is not a valid PNG. Same font size as the preview. */
export async function renderTypedNameAsPngBase64(text: string, fontFamily: string): Promise<string | null> {
  await document.fonts.load(`${largestFontSize}px ${fontFamily}`, text)
  const canvas = document.createElement('canvas')
  canvas.width = typedImageWidth
  canvas.height = typedImageHeight
  const context = canvasContext2d(canvas)
  const availableTextWidth = (typedImageWidth - 2 * typedImageSidePadding) / typedImagePixelsPerCssPixel
  const textWidthAt = (candidateFontSize: number) => measureTextWidth(text, fontFamily, candidateFontSize)
  const fontSize = largestFontSizeThatFits(textWidthAt, availableTextWidth)
  context.scale(typedImagePixelsPerCssPixel, typedImagePixelsPerCssPixel)
  context.font = `${fontSize}px ${fontFamily}`
  context.fillStyle = '#000'
  context.textBaseline = 'alphabetic'
  context.fillText(
    text,
    typedImageSidePadding / typedImagePixelsPerCssPixel,
    typedImageHeight / typedImagePixelsPerCssPixel - typedImageBaselineFromBottom,
  )
  return pngBase64FromDataUrl(canvas.toDataURL('image/png'))
}
