import { describe, expect, it } from 'vitest'
import { formatDate, formatDayLabel, formatWeekday } from './dates'

describe('date formatters', () => {
  it('writes day, month, year', () => {
    expect(formatDate('2026-10-08')).toBe('08/10/2026')
  })

  it.each([
    ['2026-10-05', 'Mon'],
    ['2026-10-08', 'Thu'],
    ['2026-10-16', 'Fri'],
    ['2026-10-17', 'Sat'],
    ['2026-10-18', 'Sun'],
  ])('%s is a %s', (date, weekday) => {
    expect(formatWeekday(date)).toBe(weekday)
  })

  it('labels a day with its weekday', () => {
    expect(formatDayLabel('2026-10-08')).toBe('Thu 08/10/2026')
  })

  it.each(['2026-13-01', '2026-02-30', '08/10/2026', ''])('rejects %j', (value) => {
    expect(() => formatDate(value)).toThrow(RangeError)
  })
})
