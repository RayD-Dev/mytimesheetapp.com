import { formatClock } from './clock'
import { formatDuration } from './hours'

interface Shift {
  start: string
  finish: string
  breakMinutes: number
  workedMinutes: number
}

/** `7:30 AM to 8:30 PM, 30 min break, 12h 30m` */
export function formatShiftLine({ start, finish, breakMinutes, workedMinutes }: Shift): string {
  return `${formatClock(start)} to ${formatClock(finish)}, ${breakMinutes} min break, ${formatDuration(workedMinutes)}`
}
