import { DateTime } from 'luxon'

const TIME_PATTERN = /^([01]?\d|2[0-3]):([0-5]\d)$/

/*
 * Scheduling restrictions (customisation):
 *   workHoursEnabled: true/false
 *   workHoursStart / workHoursEnd: 'HH:MM' in 24h local time, start must be earlier than end
 *   workHoursDays: ISO weekdays, 1 = Monday ... 7 = Sunday
 *   lunchBreakEnabled: true/false
 *   lunchBreakStart / lunchBreakEnd: 'HH:MM' silent lunch window inside the day
 *
 * When workHours is disabled (or invalid), only the optional lunch window restricts breaks.
 */
class WorkHours {
  constructor (settings) {
    this.settings = settings
  }

  get config () {
    if (!this.settings.get('workHoursEnabled')) return null

    const start = this._parseTime(this.settings.get('workHoursStart'))
    const end = this._parseTime(this.settings.get('workHoursEnd'))
    const days = this.settings.get('workHoursDays')

    if (!start || !end || !Array.isArray(days)) return null
    if (this._toMinutes(start) >= this._toMinutes(end)) return null

    const validDays = days
      .map(Number)
      .filter(day => Number.isInteger(day) && day >= 1 && day <= 7)

    if (validDays.length === 0) return null

    return { start, end, days: validDays }
  }

  get lunchConfig () {
    if (!this.settings.get('lunchBreakEnabled')) return null

    const start = this._parseTime(this.settings.get('lunchBreakStart'))
    const end = this._parseTime(this.settings.get('lunchBreakEnd'))

    if (!start || !end) return null
    if (this._toMinutes(start) >= this._toMinutes(end)) return null

    return { start, end }
  }

  _parseTime (value) {
    if (typeof value !== 'string') return null
    const match = TIME_PATTERN.exec(value.trim())
    if (!match) return null
    return { hour: Number(match[1]), minute: Number(match[2]) }
  }

  _toMinutes ({ hour, minute }) {
    return hour * 60 + minute
  }

  _minutesOfDay (dt) {
    return dt.hour * 60 + dt.minute + dt.second / 60 + dt.millisecond / 60000
  }

  _withTime (day, { hour, minute }) {
    return day.set({ hour, minute, second: 0, millisecond: 0 })
  }

  _lunchRangeFor (dt) {
    const lunch = this.lunchConfig
    if (!lunch) return null
    const day = dt.startOf('day')
    return {
      start: this._withTime(day, lunch.start),
      end: this._withTime(day, lunch.end)
    }
  }

  isLunchTime (dt = DateTime.now()) {
    const lunch = this._lunchRangeFor(dt)
    if (!lunch) return false
    return dt >= lunch.start && dt < lunch.end
  }

  _subtract (window, gap) {
    const gapStart = DateTime.max(gap.start, window.start)
    const gapEnd = DateTime.min(gap.end, window.end)
    if (gapStart >= gapEnd) return [window]

    const parts = []
    if (window.start < gapStart) parts.push({ start: window.start, end: gapStart })
    if (gapEnd < window.end) parts.push({ start: gapEnd, end: window.end })
    return parts
  }

  // Active time windows of one calendar day, with the lunch gap removed.
  _windowsForDay (day) {
    const config = this.config
    const dayStart = day.startOf('day')
    const dayEnd = dayStart.plus({ days: 1 })

    if (!config) {
      const lunch = this._lunchRangeFor(dayStart)
      const wholeDay = { start: dayStart, end: dayEnd }
      return lunch ? this._subtract(wholeDay, lunch) : [wholeDay]
    }

    const work = {
      start: this._withTime(dayStart, config.start),
      end: this._withTime(dayStart, config.end)
    }
    const lunch = this._lunchRangeFor(dayStart)
    return lunch ? this._subtract(work, lunch) : [work]
  }

  isActive (dt = DateTime.now()) {
    const config = this.config
    if (config && !config.days.includes(dt.weekday)) return false
    if (this.isLunchTime(dt)) return false
    if (!config) return true

    const minutes = this._minutesOfDay(dt)
    return minutes >= this._toMinutes(config.start) && minutes < this._toMinutes(config.end)
  }

  // Whether a break that starts `ms` from `dt` would still start inside the active time
  isActiveIn (ms, dt = DateTime.now()) {
    if (!this.isActive(dt)) return false

    const target = dt.plus({ milliseconds: ms })
    if (!this.isActive(target)) return false

    const config = this.config
    const dayStart = dt.startOf('day')
    const lunch = this._lunchRangeFor(dayStart)
    const boundaries = []

    if (config) {
      const workEnd = this._withTime(dayStart, config.end)
      if (dt < workEnd) boundaries.push(workEnd)
    }
    if (lunch && dt < lunch.start) boundaries.push(lunch.start)

    return boundaries.every(boundary => target < boundary)
  }

  // Milliseconds until the next active window starts (0 when already active)
  msUntilNextActive (dt = DateTime.now()) {
    if (this.isActive(dt)) return 0

    const config = this.config
    const startDay = dt.startOf('day')

    for (let offset = 0; offset < 9; offset++) {
      const day = startDay.plus({ days: offset })
      if (config && !config.days.includes(day.weekday)) continue

      for (const window of this._windowsForDay(day)) {
        if (window.end <= dt) continue
        const start = window.start > dt ? window.start : dt
        if (start < window.end) return Math.max(start.diff(dt).toMillis(), 0)
      }
    }

    return 0
  }
}

export default WorkHours
