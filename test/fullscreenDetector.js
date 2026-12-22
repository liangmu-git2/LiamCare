import { expect, vi } from 'vitest'
import FullscreenDetector, { analyzeFullscreenProbe, IGNORED_FULLSCREEN_APPS } from '../app/utils/fullscreenDetector'
import defaultSettings from '../app/utils/defaultSettings'

const settingsWith = (overrides = {}) => {
  const values = {
    ...defaultSettings,
    fullscreenPauseEnabled: true,
    fullscreenDetectionInterval: 60000,
    ...overrides
  }
  return { get: (key) => values[key] }
}

const probe = (overrides = {}) => ({
  ok: true,
  fullscreen: true,
  process: 'powerpnt',
  class: 'screenClass',
  ...overrides
})

describe('analyzeFullscreenProbe', () => {
  it('detects a foreground fullscreen app', () => {
    expect(analyzeFullscreenProbe(probe())).toEqual({ active: true, process: 'powerpnt' })
    expect(analyzeFullscreenProbe(probe({ process: 'chrome' })).active).toBe(true)
  })

  it('is inactive when not fullscreen or invalid', () => {
    expect(analyzeFullscreenProbe(probe({ fullscreen: false })).active).toBe(false)
    expect(analyzeFullscreenProbe(null).active).toBe(false)
    expect(analyzeFullscreenProbe({ ok: false }).active).toBe(false)
    expect(analyzeFullscreenProbe(probe({ process: '' })).active).toBe(false)
  })

  it('ignores shell surfaces and LiamCare itself', () => {
    for (const app of IGNORED_FULLSCREEN_APPS) {
      expect(analyzeFullscreenProbe(probe({ process: app })).active).toBe(false)
    }
    expect(analyzeFullscreenProbe(probe({ process: 'LiamCare.exe' })).active).toBe(false)
  })
})

describe('FullscreenDetector', () => {
  it('does not start when disabled', () => {
    const detector = new FullscreenDetector(settingsWith({ fullscreenPauseEnabled: false }), { probePath: 'fake.exe' })
    expect(detector.timer).toBe(null)
    expect(detector.enabled).toBe(false)
  })

  it('requires confirmations before entering and leaving fullscreen', () => {
    const detector = new FullscreenDetector(settingsWith({ fullscreenPauseEnabled: false }), { probePath: 'fake.exe' })
    const started = vi.fn()
    const finished = vi.fn()
    detector.on('fullscreenStarted', started)
    detector.on('fullscreenFinished', finished)

    detector._applySample(true, 'powerpnt')
    expect(detector.isFullscreen).toBe(false)
    expect(started).not.toHaveBeenCalled()

    detector._applySample(true, 'powerpnt')
    expect(detector.isFullscreen).toBe(true)
    expect(started).toHaveBeenCalledTimes(1)
    expect(started).toHaveBeenCalledWith('powerpnt')

    detector._applySample(true, 'powerpnt')
    expect(started).toHaveBeenCalledTimes(1)

    detector._applySample(false, '')
    expect(detector.isFullscreen).toBe(true)
    expect(finished).not.toHaveBeenCalled()

    detector._applySample(false, '')
    expect(detector.isFullscreen).toBe(false)
    expect(finished).toHaveBeenCalledTimes(1)
  })

  it('ignores a brief fullscreen blip between samples', () => {
    const detector = new FullscreenDetector(settingsWith({ fullscreenPauseEnabled: false }), { probePath: 'fake.exe' })
    const started = vi.fn()
    detector.on('fullscreenStarted', started)

    detector._applySample(true, 'chrome')
    detector._applySample(false, '')
    detector._applySample(true, 'chrome')
    detector._applySample(false, '')
    expect(detector.isFullscreen).toBe(false)
    expect(started).not.toHaveBeenCalled()
  })

  it('emits fullscreenFinished when stopped during fullscreen', () => {
    const detector = new FullscreenDetector(settingsWith({ fullscreenPauseEnabled: false }), { probePath: 'fake.exe' })
    const finished = vi.fn()
    detector.on('fullscreenFinished', finished)
    detector._applySample(true, 'powerpnt')
    detector._applySample(true, 'powerpnt')
    expect(detector.isFullscreen).toBe(true)

    detector.stop()
    expect(detector.isFullscreen).toBe(false)
    expect(finished).toHaveBeenCalledTimes(1)
  })

  it('parses probe output and becomes active', async () => {
    const execFileFake = (path, args, options, callback) => {
      callback(null, JSON.stringify(probe()))
    }
    const detector = new FullscreenDetector(settingsWith({ fullscreenDetectionInterval: 60000 }), {
      probePath: 'fake.exe',
      execFile: execFileFake
    })
    const started = vi.fn()
    detector.on('fullscreenStarted', started)

    await detector._tick()
    expect(detector.isFullscreen).toBe(false)
    await detector._tick()
    expect(detector.isFullscreen).toBe(true)
    expect(started).toHaveBeenCalledTimes(1)
    detector.stop()
  })

  it('treats repeated probe failures as no fullscreen', async () => {
    const execFileFake = (path, args, options, callback) => {
      callback(new Error('boom'))
    }
    const detector = new FullscreenDetector(settingsWith(), {
      probePath: 'fake.exe',
      execFile: execFileFake
    })
    await detector._tick()
    await detector._tick()
    detector._applySample(true, 'powerpnt')
    await detector._tick()
    expect(detector.failures).toBe(3)
    expect(detector.isFullscreen).toBe(false)
    detector.stop()
  })
})
