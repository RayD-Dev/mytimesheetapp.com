import { describe, expect, it } from 'vitest'
import dayEntryCases from '../../../../contract/fixtures/day-entry-validation.json'
import shiftLengthWarningCases from '../../../../contract/fixtures/shift-length-warnings.json'
import { errorMessage, validateDay, warningMessage } from './day'

describe('day validation (shared fixture cases, FR-09)', () => {
  it.each(dayEntryCases)('$description', ({ day, today, errors, workedMinutes }) => {
    const result = validateDay(day, today)
    expect(result.errors.map(({ field, code }) => ({ field, code }))).toEqual(errors)
    expect(result.workedMinutes).toBe(workedMinutes)
  })

  it('gives each failure the wording from the screen spec', () => {
    expect(errorMessage('START_MISSING')).toBe('Add a start time')
    expect(errorMessage('FINISH_MISSING')).toBe('Add a finish time')
    expect(errorMessage('FINISH_BEFORE_START')).toBe('Finish time must be after start time')
    expect(errorMessage('BREAK_TOO_LONG')).toBe('Rest break must be shorter than the shift')
    expect(errorMessage('BREAK_NOT_WHOLE_MINUTES')).toBe('Enter the rest break in whole minutes')
    expect(errorMessage('FUTURE_DAY')).toBe("Hours can't be added for future days")
  })

  // Client-only: the API never sends such a break, so these cases are not in the shared fixtures.
  it.each([-30, 7.5, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects a rest break of %s minutes as not whole minutes',
    (breakMinutes) => {
      const result = validateDay(
        { date: '2026-10-07', start: '09:00', breakMinutes, finish: '17:00' },
        '2026-10-15',
      )

      expect(result.errors.map(({ field, code }) => ({ field, code }))).toEqual([
        { field: 'breakMinutes', code: 'BREAK_NOT_WHOLE_MINUTES' },
      ])
      expect(result.workedMinutes).toBe(0)
      expect(result.warnings).toEqual([])
    },
  )

  it('carries the message on each error', () => {
    const { errors } = validateDay(
      { date: '2026-10-07', start: '07:30', breakMinutes: 0, finish: null },
      '2026-10-15',
    )
    expect(errors).toEqual([
      { field: 'finish', code: 'FINISH_MISSING', message: 'Add a finish time' },
    ])
  })
})

describe('shift warnings (shared fixture cases, FR-27)', () => {
  it.each(shiftLengthWarningCases)('$description', ({ start, finish, breakMinutes, workedMinutes, warnings }) => {
    const result = validateDay(
      { date: '2026-10-08', start, breakMinutes, finish },
      '2026-10-15',
    )
    expect(result.errors).toEqual([])
    expect(result.workedMinutes).toBe(workedMinutes)
    expect(result.warnings).toEqual(warnings)
  })

  const shiftLengthCasesWithMessage = shiftLengthWarningCases.filter(({ message }) => message !== null)
  it.each(shiftLengthCasesWithMessage)('words the warning: $description', ({ workedMinutes, message }) => {
    expect(warningMessage(workedMinutes)).toBe(message)
  })

  it('never blocks: a warned day has no errors', () => {
    const result = validateDay(
      { date: '2026-10-08', start: '09:00', breakMinutes: 0, finish: '09:45' },
      '2026-10-15',
    )
    expect(result.errors).toEqual([])
  })

  it('shows no warning on a day that has a problem', () => {
    const result = validateDay(
      { date: '2026-10-08', start: '09:00', breakMinutes: 60, finish: '10:00' },
      '2026-10-15',
    )
    expect(result.warnings).toEqual([])
  })
})
