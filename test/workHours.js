import { expect } from 'vitest'
import { DateTime } from 'luxon'
import WorkHours from '../app/utils/workHours'
import defaultSettings from '../app/utils/defaultSettings'

const settingsWith = (overrides = {}) => {
  const values = {
    ...defaultSettings,
    workHoursEnabled: true,
    workHoursStart: '09:00',
    workHoursEnd: '18:00',
    workHoursDays: [1, 2, 3, 4, 5],
    ...overrides
  }
  return { get: (key) => values[key] }
}

// 2026-12-21 is a Monday
const mon = (h, m, s = 0) => DateTime.local(2026, 12, 21, h, m, s)

describe('WorkHours', () => {
  it('does not restrict when disabled', () => {
    const workHours = new WorkHours(settingsWith({ workHoursEnabled: false }))
    expect(workHours.isActive(mon(3, 0))).toBe(true)
    expect(workHours.isActive(mon(23, 0))).toBe(true)
    expect(workHours.msUntilNextActive(mon(23, 0))).toBe(0)
    expect(workHours.isActiveIn(10 * 60 * 60 * 1000, mon(23, 0))).toBe(true)
  })

  it('treats invalid configuration as no restriction', () => {
    for (const bad of [
      { workHoursStart: '25:00' },
      { workHoursEnd: '9' },
      { workHoursStart: '18:00', workHoursEnd: '09:00' },
      { workHoursStart: '22:00', workHoursEnd: '06:00' },
      { workHoursDays: [] },
      { workHoursDays: 'mon-fri' }
    ]) {
      const workHours = new WorkHours(settingsWith(bad))
      expect(workHours.isActive(mon(3, 0))).toBe(true)
      expect(workHours.isActive(mon(23, 0))).toBe(true)
    }
  })

  it('is active inside Monday work hours', () => {
    const workHours = new WorkHours(settingsWith())
    expect(workHours.isActive(mon(8, 59, 59))).toBe(false)
    expect(workHours.isActive(mon(9, 0, 0))).toBe(true)
    expect(workHours.isActive(mon(13, 30))).toBe(true)
    expect(workHours.isActive(mon(17, 59, 59))).toBe(true)
    expect(workHours.isActive(mon(18, 0, 0))).toBe(false)
  })

  it('computes time until the next active window', () => {
    const workHours = new WorkHours(settingsWith())

    expect(workHours.msUntilNextActive(mon(8, 59, 59))).toBe(1000)
    expect(workHours.msUntilNextActive(mon(10, 0))).toBe(0)
    expect(workHours.msUntilNextActive(mon(18, 0))).toBe(15 * 60 * 60 * 1000) // Tuesday 09:00

    const sat = DateTime.local(2026, 12, 26, 10, 30) // Saturday
    expect(workHours.msUntilNextActive(sat)).toBe(((46 * 60) + 30) * 60 * 1000) // Monday 09:00

    const fri = DateTime.local(2026, 12, 25, 18, 30) // Friday evening
    expect(workHours.msUntilNextActive(fri)).toBe(((62 * 60) + 30) * 60 * 1000) // Monday 09:00

    const sun = DateTime.local(2026, 12, 27, 20, 0)
    expect(workHours.msUntilNextActive(sun)).toBe(13 * 60 * 60 * 1000) // Monday 09:00
  })

  it('only allows breaks that still start inside the work window', () => {
    const workHours = new WorkHours(settingsWith())
    const fortyMinutes = 40 * 60 * 1000

    expect(workHours.isActiveIn(fortyMinutes, mon(9, 0))).toBe(true)
    expect(workHours.isActiveIn(fortyMinutes, mon(17, 19, 59))).toBe(true) // 17:59:59 start
    expect(workHours.isActiveIn(fortyMinutes, mon(17, 20, 0))).toBe(false) // would be 18:00:00
    expect(workHours.isActiveIn(fortyMinutes, mon(17, 40))).toBe(false)
    expect(workHours.isActiveIn(fortyMinutes, mon(19, 0))).toBe(false)
  })

  it('supports custom work days', () => {
    const workHours = new WorkHours(settingsWith({ workHoursDays: [6, 7] })) // weekend only
    expect(workHours.isActive(mon(10, 0))).toBe(false)
    expect(workHours.isActive(DateTime.local(2026, 12, 26, 10, 0))).toBe(true)
  })

  it('keeps the lunch break quiet and excludes it from active windows', () => {
    const workHours = new WorkHours(settingsWith())
    expect(workHours.isLunchTime(mon(11, 59, 59))).toBe(false)
    expect(workHours.isLunchTime(mon(12, 0))).toBe(true)
    expect(workHours.isLunchTime(mon(13, 29, 59))).toBe(true)
    expect(workHours.isLunchTime(mon(13, 30))).toBe(false)
    expect(workHours.isActive(mon(12, 30))).toBe(false)
    expect(workHours.isActive(mon(13, 29, 59))).toBe(false)
    expect(workHours.isActive(mon(13, 30))).toBe(true)
    expect(workHours.msUntilNextActive(mon(11, 30))).toBe(0)
    expect(workHours.msUntilNextActive(mon(12, 30))).toBe(60 * 60 * 1000)
  })

  it('does not schedule a break that would start inside lunch', () => {
    const workHours = new WorkHours(settingsWith())
    const fortyMinutes = 40 * 60 * 1000
    expect(workHours.isActiveIn(fortyMinutes, mon(11, 19, 59))).toBe(true) // 11:59:59
    expect(workHours.isActiveIn(fortyMinutes, mon(11, 20))).toBe(false) // 12:00:00
    expect(workHours.isActiveIn(fortyMinutes, mon(12, 30))).toBe(false)
    expect(workHours.isActiveIn(fortyMinutes, mon(13, 10))).toBe(false) // still lunch, wait until 13:30
    expect(workHours.isActiveIn(fortyMinutes, mon(13, 30))).toBe(true) // starts 14:10
  })

  it('can disable lunch break or customise its range', () => {
    const noLunch = new WorkHours(settingsWith({ lunchBreakEnabled: false }))
    expect(noLunch.isLunchTime(mon(12, 30))).toBe(false)
    expect(noLunch.isActive(mon(12, 30))).toBe(true)

    const custom = new WorkHours(settingsWith({ lunchBreakStart: '11:30', lunchBreakEnd: '12:00' }))
    expect(custom.isActive(mon(11, 45))).toBe(false)
    expect(custom.isActive(mon(12, 15))).toBe(true)

    const invalid = new WorkHours(settingsWith({ lunchBreakStart: '13:00', lunchBreakEnd: '12:00' }))
    expect(invalid.isLunchTime(mon(12, 30))).toBe(false)
  })
})
