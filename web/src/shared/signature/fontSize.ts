export const largestFontSize = 32
export const smallestFontSize = 20

/** Shrinks from the largest size a pixel at a time; if even the smallest is too wide, returns the smallest. */
export function largestFontSizeThatFits(
  widthAtFontSize: (fontSize: number) => number,
  availableWidth: number,
): number {
  for (let fontSize = largestFontSize; fontSize > smallestFontSize; fontSize--) {
    if (widthAtFontSize(fontSize) <= availableWidth) return fontSize
  }
  return smallestFontSize
}
