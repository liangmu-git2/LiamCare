import EventEmitter from 'events'
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import log from 'electron-log/main.js'
import { normalizeAppName } from './meetingDetector.js'

// Shell / system surfaces that cover the screen but are not an app the user is
// actively presenting or watching.
export const IGNORED_FULLSCREEN_APPS = [
  'liamcare', 'meetingsense', 'fullscreensense', 'explorer', 'searchhost',
  'shellexperiencehost', 'startmenuexperiencehost', 'lockapp'
]

const CONFIRMATIONS_TO_ENTER = 2
const CONFIRMATIONS_TO_EXIT = 2
const MAX_PROBE_FAILURES = 3
const FALLBACK_CHECK_INTERVAL = 300000

export function analyzeFullscreenProbe (probe) {
  const result = { active: false, process: '' }
  if (!probe || probe.ok !== true || probe.fullscreen !== true) return result

  const app = normalizeAppName(probe.process)
  if (!app || IGNORED_FULLSCREEN_APPS.includes(app)) return result

  result.active = true
  result.process = app
  return result
}

function resolveProbePath () {
  if (process.env.STRETCHLY_FULLSCREEN_PROBE) return process.env.STRETCHLY_FULLSCREEN_PROBE
  if (process.platform !== 'win32') return null

  const candidates = []
  if (process.resourcesPath) {
    candidates.push(join(process.resourcesPath, 'helpers', 'FullscreenSense.exe'))
  }
  candidates.push(join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'build', 'helpers', 'FullscreenSense.exe'))
  return candidates.find(candidate => existsSync(candidate)) || null
}

class FullscreenDetector extends EventEmitter {
  constructor (settings, options = {}) {
    super()
    this.settings = settings
    this.probePath = options.probePath !== undefined ? options.probePath : resolveProbePath()
    this.execFileFn = options.execFile || execFile
    this.timer = null
    this.inFlight = false
    this.enabled = false
    this.isFullscreen = false
    this.rawHits = 0
    this.rawMisses = 0
    this.failures = 0
    this.lastProcess = null
    this.interval = this._interval()
    this.start()
  }

  _interval () {
    const value = Number(this.settings.get('fullscreenDetectionInterval'))
    return Number.isFinite(value) && value >= 1000 ? value : 3000
  }

  start () {
    if (this.timer) return
    if (!this.settings.get('fullscreenPauseEnabled')) return
    if (!this.probePath) {
      log.info('LiamCare: fullscreen detection is not available on this system')
      return
    }
    this.enabled = true
    this.interval = this._interval()
    log.info('LiamCare: starting fullscreen detection')
    this._tick()
    this.timer = setInterval(() => { this._tick() }, this.interval)
  }

  stop () {
    const wasFullscreen = this.isFullscreen
    if (this.timer) {
      clearInterval(this.timer)
      this.timer = null
      log.info('LiamCare: stopping fullscreen detection')
    }
    this.enabled = false
    this._resetSample()
    if (wasFullscreen) {
      this.emit('fullscreenFinished')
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
    this.isFullscreen = false
    this.rawHits = 0
    this.rawMisses = 0
    this.failures = 0
    this.lastProcess = null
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
        // Keep failing: treat as "no fullscreen" instead of staying paused forever.
      } else {
        this.failures = 0
      }
      const { active, process: app } = probe
        ? analyzeFullscreenProbe(probe)
        : { active: false, process: '' }
      this._applySample(active, app)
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
              log.error(`LiamCare: fullscreen probe failed: ${error.message || error}`)
            }
            resolve(null)
            return
          }
          try {
            resolve(JSON.parse(String(stdout).trim()))
          } catch (e) {
            if (this.failures === 0) {
              log.error(`LiamCare: fullscreen probe returned invalid data: ${e.message}`)
            }
            resolve(null)
          }
        })
      } catch (e) {
        log.error(`LiamCare: fullscreen probe could not be started: ${e.message}`)
        resolve(null)
      }
    })
  }

  _applySample (active, processName = '') {
    if (active) {
      this.rawHits += 1
      this.rawMisses = 0
      if (!this.isFullscreen && this.rawHits >= CONFIRMATIONS_TO_ENTER) {
        this.isFullscreen = true
        this.lastProcess = processName || 'fullscreen'
        log.info(`LiamCare: fullscreen app detected (${this.lastProcess})`)
        this.emit('fullscreenStarted', this.lastProcess)
      }
    } else {
      this.rawMisses += 1
      this.rawHits = 0
      if (this.isFullscreen && this.rawMisses >= CONFIRMATIONS_TO_EXIT) {
        this.isFullscreen = false
        this.lastProcess = null
        log.info('LiamCare: fullscreen app finished')
        this.emit('fullscreenFinished')
      }
    }
  }
}

export const FULLSCREEN_FALLBACK_CHECK_INTERVAL = FALLBACK_CHECK_INTERVAL

export default FullscreenDetector
