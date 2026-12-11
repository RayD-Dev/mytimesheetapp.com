import { expect, it } from 'vitest'
import { largestFontSizeThatFits } from './fontSize'

// Pretend each character is half as wide as the font size is tall.
const widthOfCharacters = (characters: number) => (fontSize: number) => characters * fontSize * 0.5

it('keeps 32px when the text fits', () => {
  expect(largestFontSizeThatFits(widthOfCharacters(10), 200)).toBe(32)
})

it('shrinks to the largest size that fits', () => {
  expect(largestFontSizeThatFits(widthOfCharacters(10), 125)).toBe(25)
  expect(largestFontSizeThatFits(widthOfCharacters(10), 100)).toBe(20)
})

it('stops at 20px even when the text still does not fit', () => {
  expect(largestFontSizeThatFits(widthOfCharacters(100), 100)).toBe(20)
})
