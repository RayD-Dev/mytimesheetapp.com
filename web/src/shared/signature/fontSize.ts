export const largestFontSize = 32
export const smallestFontSize = 20

export function measureTextWidth(text: string, fontFamily: string, fontSize: number): number {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas is not available')

  context.font = `${fontSize}px ${fontFamily}`
  return context.measureText(text).width
}

/**
 * What: Shrinks from the largest size a pixel at a time; if even the smallest is too wide, returns the smallest.
 * Why?: Because we support variable-width fonts we have to measure the actual text width at each font size.
**/
export function largestFontSizeThatFits(text: string, fontFamily: string, availableWidth: number): number {
  for (let fontSize = largestFontSize; fontSize > smallestFontSize; fontSize--) {
    if (measureTextWidth(text, fontFamily, fontSize) <= availableWidth) return fontSize
  }

  return smallestFontSize
}
