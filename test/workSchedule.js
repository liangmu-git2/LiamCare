import { expect } from 'vitest'
import {
  buildWorkSchedulePreview,
  formatMinutes,
  isValidTimeRange,
  parseTimeToMinutes,
  planSegmentBreaks
} from '../app/utils/workSchedule'

const baseSettings = {
  workHoursEnabled: true,
  workStart: '09:00',
  workEnd: '18:00',
  lunchBreakEnabled: true,
  lunchStart: '12:00',
  lunchEnd: '14:00',
  intervalMinutes: 45,
  breakSeconds: 120
}

describe('workSchedule helpers', () => {
  it('parses and formats HH:MM values', () => {
    expect(parseTimeToMinutes('09:05')).toBe(545)
    expect(parseTimeToMinutes('9:05')).toBe(545)
    expect(parseTimeToMinutes('24:00')).toBeNull()
    expect(parseTimeToMinutes('9')).toBeNull()
    expect(formatMinutes(585)).toBe('09:45')
    expect(formatMinutes(1439)).toBe('23:59')
  })

  it('validates time ranges', () => {
    expect(isValidTimeRange('09:00', '18:00')).toBe(true)
    expect(isValidTimeRange('18:00', '09:00')).toBe(false)
    expect(isValidTimeRange('09:00', '09:00')).toBe(false)
    expect(isValidTimeRange('', '18:00')).toBe(false)
  })

  it('plans segment breaks using interval + break duration cycles', () => {
    const breaks = planSegmentBreaks({ start: 9 * 60, end: 12 * 60 }, 45, 2)
    expect(breaks.map(item => formatMinutes(item.start))).toEqual(['09:45', '10:32', '11:19'])
    expect(breaks.map(item => formatMinutes(item.end))).toEqual(['09:47', '10:34', '11:21'])
  })

  it('splits morning and afternoon around lunch and restarts at lunch end', () => {
    const preview = buildWorkSchedulePreview(baseSettings)
    expect(preview.valid).toBe(true)
    expect(preview.lunch).toEqual({ start: 12 * 60, end: 14 * 60 })

    expect(preview.segments.map(segment => segment.id)).toEqual(['morning', 'afternoon'])
    expect(preview.segments[0]).toMatchObject({ start: 9 * 60, end: 12 * 60 })
    expect(preview.segments[1]).toMatchObject({ start: 14 * 60, end: 18 * 60 })

    expect(preview.segments[0].breaks.map(item => formatMinutes(item.start)))
      .toEqual(['09:45', '10:32', '11:19'])
    expect(preview.segments[1].breaks.map(item => formatMinutes(item.start)))
      .toEqual(['14:45', '15:32', '16:19', '17:06', '17:53'])
  })

  it('adapts the morning plan to a custom work start time', () => {
    const preview = buildWorkSchedulePreview({ ...baseSettings, workStart: '09:30' })
    expect(preview.segments[0].breaks.map(item => formatMinutes(item.start)))
      .toEqual(['10:15', '11:02', '11:49'])
  })

  it('returns a single segment when lunch break is disabled', () => {
    const preview = buildWorkSchedulePreview({ ...baseSettings, lunchBreakEnabled: false })
    expect(preview.segments).toHaveLength(1)
    expect(preview.segments[0].id).toBe('work')
    expect(preview.lunch).toBeNull()
  })

  it('reports invalid work and lunch ranges', () => {
    expect(buildWorkSchedulePreview({ ...baseSettings, workStart: '18:00', workEnd: '09:00' }))
      .toMatchObject({ valid: false, error: 'work-range' })
    expect(buildWorkSchedulePreview({ ...baseSettings, lunchStart: '14:00', lunchEnd: '12:00' }))
      .toMatchObject({ valid: false, error: 'lunch-range' })
  })

  it('handles disabled work hours', () => {
    expect(buildWorkSchedulePreview({ ...baseSettings, workHoursEnabled: false }))
      .toEqual({ enabled: false, valid: true, segments: [], lunch: null })
  })
})
