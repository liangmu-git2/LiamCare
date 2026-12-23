const TIME_PATTERN = /^([01]?\d|2[0-3]):([0-5]\d)$/

export const DEFAULT_BREAK_INTERVAL_MINUTES = 45

export function parseTimeToMinutes (value) {
  if (typeof value !== 'string') return null
  const match = TIME_PATTERN.exec(value.trim())
  if (!match) return null
  return Number(match[1]) * 60 + Number(match[2])
}

export function formatMinutes (minutes) {
  const normalized = ((Math.round(Number(minutes) || 0) % 1440) + 1440) % 1440
  const hours = Math.floor(normalized / 60)
  const mins = normalized % 60
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`
}

export function isValidTimeRange (start, end) {
  const startMinutes = parseTimeToMinutes(start)
  const endMinutes = parseTimeToMinutes(end)
  return startMinutes !== null && endMinutes !== null && startMinutes < endMinutes
}

export function normalizeIntervalMinutes (value, fallback = DEFAULT_BREAK_INTERVAL_MINUTES) {
  const minutes = Number(value)
  if (!Number.isFinite(minutes) || minutes <= 0) return fallback
  return Math.max(1, Math.round(minutes))
}

export function planSegmentBreaks (segment, intervalMinutes, breakMinutes = 0) {
  const interval = normalizeIntervalMinutes(intervalMinutes)
  const duration = Math.max(0, Math.round(Number(breakMinutes) || 0))
  const breaks = []
  let cursor = segment.start

  while (breaks.length < 100) {
    const start = cursor + interval
    const end = start + duration
    if (end > segment.end) break
    breaks.push({ start, end })
    cursor = end
  }

  return breaks
}

/*
 * Build the theoretical morning / afternoon cadence shown in preferences.
 * The main process resumes with a full interval after lunch, so each active
 * window starts its own cycle from the window start (e.g. 09:00 and 14:00).
 */
export function buildWorkSchedulePreview ({
  workHoursEnabled = true,
  workStart,
  workEnd,
  lunchBreakEnabled = false,
  lunchStart,
  lunchEnd,
  intervalMinutes = DEFAULT_BREAK_INTERVAL_MINUTES,
  breakSeconds = 0
} = {}) {
  let lunchStartMinutes = null
  let lunchEndMinutes = null

  if (lunchBreakEnabled) {
    lunchStartMinutes = parseTimeToMinutes(lunchStart)
    lunchEndMinutes = parseTimeToMinutes(lunchEnd)
    if (lunchStartMinutes === null || lunchEndMinutes === null || lunchStartMinutes >= lunchEndMinutes) {
      return { enabled: workHoursEnabled, valid: false, error: 'lunch-range', segments: [], lunch: null }
    }
  }

  if (!workHoursEnabled) {
    return { enabled: false, valid: true, segments: [], lunch: null }
  }

  const start = parseTimeToMinutes(workStart)
  const end = parseTimeToMinutes(workEnd)
  if (start === null || end === null || start >= end) {
    return { enabled: true, valid: false, error: 'work-range', segments: [], lunch: null }
  }

  const interval = normalizeIntervalMinutes(intervalMinutes)
  const durationSeconds = Math.max(0, Math.round(Number(breakSeconds) || 0))
  const breakMinutes = Math.round(durationSeconds / 60)
  let windows = [{ id: 'work', start, end }]
  let lunch = null

  if (lunchBreakEnabled) {
    const quietStart = Math.max(lunchStartMinutes, start)
    const quietEnd = Math.min(lunchEndMinutes, end)
    if (quietStart < quietEnd) {
      lunch = { start: quietStart, end: quietEnd }
      const split = []
      if (quietStart > start) split.push({ id: 'morning', start, end: quietStart })
      if (quietEnd < end) split.push({ id: 'afternoon', start: quietEnd, end })
      windows = split.length === 1 ? [{ ...split[0], id: 'work' }] : split
    }
  }

  const segments = windows.map(segment => ({
    ...segment,
    breaks: planSegmentBreaks(segment, interval, breakMinutes)
  }))

  return {
    enabled: true,
    valid: true,
    segments,
    lunch,
    intervalMinutes: interval,
    breakMinutes,
    breakSeconds: durationSeconds
  }
}
