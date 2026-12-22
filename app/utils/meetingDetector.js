import EventEmitter from 'events'
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import log from 'electron-log/main.js'

// Process names (lower-case, without .exe) of the meeting applications we watch.
// wemeetapp = Tencent Meeting (WeMeet), DingTalk + its tblive (meeting / live plugin) helper = DingTalk.
export const TARGET_APPS = ['wemeetapp', 'dingtalk', 'tblive', 'dingmeetingbuddy']

// Consecutive probe results needed before (re)acting, so short sounds (a DingTalk
// message ping, a two second voice message) never count as a meeting.
const CONFIRMATIONS_TO_ENTER = 2
const CONFIRMATIONS_TO_EXIT = 2
const MAX_PROBE_FAILURES = 3
const FALLBACK_CHECK_INTERVAL = 300000

export function normalizeAppName (value) {
  if (typeof value !== 'string') return ''
  const base = value.split(/[\\/#]/).pop() || ''
  return base.trim().toLowerCase().replace(/\.exe$/, '')
}

// Turns a raw MeetingSense probe into a simple { active, reasons, apps } decision.
export function analyzeProbe (probe) {
  const result = { active: false, reasons: [], apps: [] }
  if (!probe || probe.ok !== true || !probe.targetsRunning) return result

  const apps = new Set()
  const check = (list, kind) => {
    for (const entry of list || []) {
      const app = normalizeAppName(entry)
      if (TARGET_APPS.includes(app)) {
        result.reasons.push(`${kind}:${app}`)
        apps.add(app)
      }
    }
  }

  // NOTE: the Windows ConsentStore microphone / webcam timestamps (micInUse / camInUse
  // in the probe) are intentionally not used here. On Windows 11 they are not updated
  // while an app is actually capturing (observed during a live DingTalk call), and a
  // stale "LastUsedTimeStop == 0" entry would pause breaks forever. Active Core Audio
  // sessions (playback + capture) are the reliable signal instead.
  check(probe.captureActive, 'capture')
  check(probe.renderActive, 'audio')

  result.reasons = [...new Set(result.reasons)]
  result.apps = [...apps]
  result.active = result.reasons.length > 0
  return result
}

function resolveProbePath () {
  if (process.env.STRETCHLY_MEETING_PROBE) return process.env.STRETCHLY_MEETING_PROBE
  if (process.platform !== 'win32') return null

  const candidates = []
  if (process.resourcesPath) {
    candidates.push(join(process.resourcesPath, 'helpers', 'MeetingSense.exe'))
  }
  candidates.push(join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'build', 'helpers', 'MeetingSense.exe'))
  return candidates.find(candidate => existsSync(candidate)) || null
}

class MeetingDetector extends EventEmitter {
  constructor (settings, options = {}) {
    super()
    this.settings = settings
    this.probePath = options.probePath !== undefined ? options.probePath : resolveProbePath()
    this.execFileFn = options.execFile || execFile
    this.timer = null
    this.inFlight = false
    this.enabled = false
    this.isInMeeting = false
    this.rawHits = 0
    this.rawMisses = 0
    this.failures = 0
    this.lastReason = null
    this.interval = this._interval()
    this.start()
  }

  _interval () {
    const value = Number(this.settings.get('meetingDetectionInterval'))
    return Number.isFinite(value) && value >= 1000 ? value : 3000
  }

  get isSchedulerCleared () {
    return this.isInMeeting
  }

  start () {
    if (this.timer) return
    if (!this.settings.get('meetingDetectionEnabled')) return
    if (!this.probePath) {
      log.info('LiamCare: meeting detection is not available on this system')
      return
    }
    this.enabled = true
    this.interval = this._interval()
    log.info('LiamCare: starting meeting detection')
    this._tick()
    this.timer = setInterval(() => { this._tick() }, this.interval)
  }

  stop () {
    const wasInMeeting = this.isInMeeting
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
      log.info('LiamCare: stopping meeting detection')
    }
    this.enabled = false
    this._resetSample()
    if (wasInMeeting) {
      this.emit('meetingFinished')
    }
  }

  reset () {
    this._resetSample()
  }

  reinitialize (settings) {
    this.settings = settings
    this.stop()
    this.start()
  }

  _resetSample () {
    this.isInMeeting = false
    this.rawHits = 0
    this.rawMisses = 0
    this.failures = 0
    this.lastReason = null
  }

  async _tick () {
    if (this.inFlight || !this.enabled) return
    this.inFlight = true
    try {
      const probe = await this._probe()
      if (!this.enabled) return
      if (!probe) {
        this.failures += 1
        if (this.failures < MAX_PROBE_FAILURES) return
        // Keep failing: treat as "no meeting" instead of staying paused forever.
      } else {
        this.failures = 0
      }
      const { active, reasons } = probe ? analyzeProbe(probe) : { active: false, reasons: [] }
      this._applySample(active, reasons)
    } finally {
      this.inFlight = false
    }
  }

  _probe () {
    return new Promise((resolve) => {
      try {
        this.execFileFn(this.probePath, [], { timeout: 5000, windowsHide: true, encoding: 'utf8' }, (error, stdout) => {
          if (error) {
            if (this.failures === 0) {
              log.error(`LiamCare: meeting probe failed: ${error.message || error}`)
            }
            resolve(null)
            return
          }
          try {
            resolve(JSON.parse(String(stdout).trim()))
          } catch (e) {
            if (this.failures === 0) {
              log.error(`LiamCare: meeting probe returned invalid data: ${e.message}`)
            }
            resolve(null)
          }
        })
      } catch (e) {
        log.error(`LiamCare: meeting probe could not be started: ${e.message}`)
        resolve(null)
      }
    })
  }

  _applySample (active, reasons = []) {
    if (active) {
      this.rawHits += 1
      this.rawMisses = 0
      if (!this.isInMeeting && this.rawHits >= CONFIRMATIONS_TO_ENTER) {
        this.isInMeeting = true
        this.lastReason = reasons[0] || 'meeting'
        log.info(`LiamCare: meeting detected (${reasons.join(', ')})`)
        this.emit('meetingStarted', this.lastReason, reasons)
      }
    } else {
      this.rawMisses += 1
      this.rawHits = 0
      if (this.isInMeeting && this.rawMisses >= CONFIRMATIONS_TO_EXIT) {
        this.isInMeeting = false
        this.lastReason = null
        log.info('LiamCare: meeting finished')
        this.emit('meetingFinished')
      }
    }
  }
}

export const MEETING_FALLBACK_CHECK_INTERVAL = FALLBACK_CHECK_INTERVAL

export default MeetingDetector
