import { beforeEach, expect, it, vi } from 'vitest'
import { largestFontSizeThatFits } from './fontSize'

// jsdom has no canvas: pretend each character is half as wide as the font size is tall.
beforeEach(() => {
  const context = {
    font: '',
    measureText(text: string) { return { width: text.length * 0.5 * Number.parseInt(this.font) } },
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D)
})

const tenCharacters = 'x'.repeat(10)
const hundredCharacters = 'x'.repeat(100)

it('keeps 32px when the text fits', () => {
  expect(largestFontSizeThatFits(tenCharacters, 'serif', 200)).toBe(32)
})

it('shrinks to the largest size that fits', () => {
  expect(largestFontSizeThatFits(tenCharacters, 'serif', 125)).toBe(25)
  expect(largestFontSizeThatFits(tenCharacters, 'serif', 100)).toBe(20)
})

it('stops at 20px even when the text still does not fit', () => {
  expect(largestFontSizeThatFits(hundredCharacters, 'serif', 100)).toBe(20)
})
