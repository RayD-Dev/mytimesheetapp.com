import { parseClock } from '../time/clock'
import { formatDuration } from '../time/hours'

// FR-09 and FR-27 mirror the server for instant feedback; the server's verdict wins.
// "Finish after start" lives only here so overnight shifts (M2) change one place.
// BREAK_NOT_WHOLE_MINUTES is client-only: the API's Minutes type already rejects such a break.

export type DayErrorCode =
  | 'START_MISSING'
  | 'FINISH_MISSING'
  | 'FINISH_BEFORE_START'
  | 'BREAK_TOO_LONG'
  | 'BREAK_NOT_WHOLE_MINUTES'
  | 'FUTURE_DAY'

export type DayField = 'date' | 'start' | 'breakMinutes' | 'finish'
export type DayWarningCode = 'SHORT_SHIFT' | 'LONG_SHIFT'

export interface DayInput {
  date: string
  start: string | null
  breakMinutes: number
  finish: string | null
}

export interface DayError {
  field: DayField
  code: DayErrorCode
  message: string
}

export interface DayResult {
  errors: DayError[]
  /** Zero whenever the day is empty or has an error. */
  workedMinutes: number
  warnings: DayWarningCode[]
}

const errorMessages: Record<DayErrorCode, string> = {
  START_MISSING: 'Add a start time',
  FINISH_MISSING: 'Add a finish time',
  FINISH_BEFORE_START: 'Finish time must be after start time',
  BREAK_TOO_LONG: 'Rest break must be shorter than the shift',
  BREAK_NOT_WHOLE_MINUTES: 'Enter the rest break in whole minutes',
  FUTURE_DAY: "Hours can't be added for future days",
}

// FR-27: warn on 1 hour or less, or more than 12 hours, worked.
const shortShiftUpToMinutes = 60
const longShiftOverMinutes = 12 * 60

export function errorMessage(code: DayErrorCode): string {
  return errorMessages[code]
}

export function warningMessage(workedMinutes: number): string {
  return `This shift is ${formatDuration(workedMinutes)}. Is AM/PM correct?`
}

function dayError(field: DayField, code: DayErrorCode): DayError {
  return { field, code, message: errorMessages[code] }
}

function dayWithNoWorkedTime(errors: DayError[]): DayResult {
  return { errors, workedMinutes: 0, warnings: [] }
}

function shiftWarnings(workedMinutes: number): DayWarningCode[] {
  if (workedMinutes <= shortShiftUpToMinutes) return ['SHORT_SHIFT']
  if (workedMinutes > longShiftOverMinutes) return ['LONG_SHIFT']
  return []
}

/** `today` comes from the API, never the device clock. Dates are `YYYY-MM-DD`, so text order is date order. */
export function validateDay(day: DayInput, today: string): DayResult {
  const isEmpty = day.start === null && day.finish === null && day.breakMinutes === 0
  if (isEmpty) return dayWithNoWorkedTime([])

  if (day.date > today) return dayWithNoWorkedTime([dayError('date', 'FUTURE_DAY')])

  const breakIsWholeMinutes = Number.isInteger(day.breakMinutes) && day.breakMinutes >= 0
  if (!breakIsWholeMinutes) return dayWithNoWorkedTime([dayError('breakMinutes', 'BREAK_NOT_WHOLE_MINUTES')])

  const startMinutes = day.start === null ? null : parseClock(day.start)
  const finishMinutes = day.finish === null ? null : parseClock(day.finish)
  const missingTimeErrors: DayError[] = []
  if (startMinutes === null) missingTimeErrors.push(dayError('start', 'START_MISSING'))
  if (finishMinutes === null) missingTimeErrors.push(dayError('finish', 'FINISH_MISSING'))
  if (startMinutes === null || finishMinutes === null) return dayWithNoWorkedTime(missingTimeErrors)

  const shiftMinutes = finishMinutes - startMinutes
  if (shiftMinutes <= 0) return dayWithNoWorkedTime([dayError('finish', 'FINISH_BEFORE_START')])
  if (day.breakMinutes >= shiftMinutes) return dayWithNoWorkedTime([dayError('breakMinutes', 'BREAK_TOO_LONG')])

  const workedMinutes = shiftMinutes - day.breakMinutes
  return { errors: [], workedMinutes, warnings: shiftWarnings(workedMinutes) }
}
