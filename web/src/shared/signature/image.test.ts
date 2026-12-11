import { expect, it } from 'vitest'
import { pngBase64FromDataUrl } from './image'
import { maxImageBase64Length } from './types'

const pngBase64 = 'iVBORw0KGgoAAAANSUhEUg'

it('returns the base64 PNG without the data URL prefix', () => {
  expect(pngBase64FromDataUrl(`data:image/png;base64,${pngBase64}`)).toBe(pngBase64)
})

it.each([
  ['a JPEG data URL', `data:image/jpeg;base64,${pngBase64}`],
  ['no data URL prefix', pngBase64],
  ['bytes that are not a PNG', 'data:image/png;base64,AAAAAAAAAAAAAAAA'],
  ['an image over the contract limit', `data:image/png;base64,${pngBase64}${'A'.repeat(maxImageBase64Length)}`],
  ['an empty string', ''],
])('rejects %s', (_label, dataUrl) => {
  expect(pngBase64FromDataUrl(dataUrl)).toBeNull()
})
