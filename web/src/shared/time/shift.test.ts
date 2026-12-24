import { expect, it } from 'vitest'
import { formatShiftLine } from './shift'

it('reads a shift as in the design', () => {
  expect(
    formatShiftLine({ start: '07:30', finish: '20:30', breakMinutes: 30, workedMinutes: 750 }),
  ).toBe('7:30 AM to 8:30 PM, 30 min break, 12h 30m')
})
