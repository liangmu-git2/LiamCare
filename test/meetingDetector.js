import { expect, vi } from 'vitest'
import MeetingDetector, { analyzeProbe, normalizeAppName } from '../app/utils/meetingDetector'
import defaultSettings from '../app/utils/defaultSettings'

const settingsWith = (overrides = {}) => {
  const values = {
    ...defaultSettings,
    meetingDetectionEnabled: true,
    meetingDetectionInterval: 60000,
    ...overrides
  }
  return { get: (key) => values[key] }
}

const probe = (overrides = {}) => ({
  ok: true,
  targetsRunning: true,
  windows: [],
  micInUse: [],
  camInUse: [],
  renderActive: [],
  captureActive: [],
  ...overrides
})

describe('normalizeAppName', () => {
  it('normalizes process names, paths and ConsentStore keys', () => {
    expect(normalizeAppName('C:#Program Files#Tencent#WeMeet#WeMeetApp.exe')).toBe('wemeetapp')
    expect(normalizeAppName('D:#Program Files#DingDing#main#current#DingTalk.exe')).toBe('dingtalk')
    expect(normalizeAppName('C:\\Program Files\\App\\WeMeet.exe')).toBe('wemeet')
    expect(normalizeAppName('DingTalk')).toBe('dingtalk')
    expect(normalizeAppName('wemeetapp')).toBe('wemeetapp')
    expect(normalizeAppName(null)).toBe('')
    expect(normalizeAppName(undefined)).toBe('')
  })
})

describe('analyzeProbe', () => {
  it('is inactive for idle apps', () => {
    expect(analyzeProbe(probe()).active).toBe(false)
    expect(analyzeProbe(probe({
      windows: [
        { exe: 'wemeetapp', class: 'Qt680QWindowIcon', title: '腾讯会议' },
        { exe: 'dingtalk', class: 'Qt51511QWindowIcon', title: '钉钉' }
      ]
    })).active).toBe(false)
    expect(analyzeProbe({ ok: true, targetsRunning: false, micInUse: ['C:#Program Files#Tencent#WeMeet#WeMeetApp.exe'] }).active).toBe(false)
    expect(analyzeProbe(null).active).toBe(false)
    expect(analyzeProbe({ ok: false }).active).toBe(false)
  })

  it('detects active audio playback and capture of meeting apps', () => {
    expect(analyzeProbe(probe({ renderActive: ['wemeetapp'] })).reasons).toContain('audio:wemeetapp')
    expect(analyzeProbe(probe({ renderActive: ['dingtalk'] })).reasons).toContain('audio:dingtalk')
    expect(analyzeProbe(probe({ captureActive: ['wemeetapp'] })).reasons).toContain('capture:wemeetapp')
  })

  it('does not trust stale ConsentStore microphone/camera entries', () => {
    const result = analyzeProbe(probe({
      micInUse: ['C:#Program Files#Tencent#WeMeet#WeMeetApp.exe'],
      camInUse: ['D:#Program Files#DingDing#main#current#DingTalk.exe']
    }))
    expect(result.active).toBe(false)
  })

  it('detects DingTalk tblive audio (meeting / call engine)', () => {
    const result = analyzeProbe(probe({ renderActive: ['tblive'], captureActive: ['tblive'] }))
    expect(result.active).toBe(true)
    expect(result.reasons).toContain('audio:tblive')
    expect(result.reasons).toContain('capture:tblive')
  })

  it('does not rely on window titles', () => {
    const result = analyzeProbe(probe({
      windows: [{ exe: 'tblive', class: 'Qt51511QWindow', title: '语音通话' }]
    }))
    expect(result.active).toBe(false)
  })

  it('ignores other applications and non meeting audio', () => {
    const result = analyzeProbe(probe({
      micInUse: ['C:#Program Files#Tencent#Weixin#Weixin.exe'],
      camInUse: ['C:#Program Files#Google#Chrome#Application#chrome.exe'],
      renderActive: ['pwsh', 'Weixin'],
      captureActive: ['obs64'],
      windows: [
        { exe: 'weixin', class: 'Qt', title: '腾讯会议' },
        { exe: 'dingtalk', class: 'Qt51511QWindowIcon', title: '钉钉' }
      ]
    }))
    expect(result.active).toBe(false)
    expect(result.reasons).toEqual([])
  })
})

describe('MeetingDetector', () => {
  it('does not start when disabled', () => {
    const detector = new MeetingDetector(settingsWith({ meetingDetectionEnabled: false }), { probePath: 'fake.exe' })
    expect(detector.timer).toBe(null)
    expect(detector.enabled).toBe(false)
  })

  it('requires confirmations before entering and leaving a meeting', () => {
    const detector = new MeetingDetector(settingsWith({ meetingDetectionEnabled: false }), { probePath: 'fake.exe' })
    const started = vi.fn()
    const finished = vi.fn()
    detector.on('meetingStarted', started)
    detector.on('meetingFinished', finished)

    detector._applySample(true, ['audio:wemeetapp'])
    expect(detector.isInMeeting).toBe(false)
    expect(started).not.toHaveBeenCalled()

    detector._applySample(true, ['audio:wemeetapp'])
    expect(detector.isInMeeting).toBe(true)
    expect(started).toHaveBeenCalledTimes(1)

    detector._applySample(true, ['audio:wemeetapp'])
    expect(started).toHaveBeenCalledTimes(1)

    detector._applySample(false, [])
    expect(detector.isInMeeting).toBe(true)
    expect(finished).not.toHaveBeenCalled()

    detector._applySample(false, [])
    expect(detector.isInMeeting).toBe(false)
    expect(finished).toHaveBeenCalledTimes(1)
  })

  it('ignores a single short sound between samples', () => {
    const detector = new MeetingDetector(settingsWith({ meetingDetectionEnabled: false }), { probePath: 'fake.exe' })
    const started = vi.fn()
    detector.on('meetingStarted', started)

    detector._applySample(true, ['audio:dingtalk'])
    detector._applySample(false, [])
    detector._applySample(true, ['audio:dingtalk'])
    detector._applySample(false, [])
    expect(detector.isInMeeting).toBe(false)
    expect(started).not.toHaveBeenCalled()
  })

  it('emits meetingFinished when stopped during a meeting', () => {
    const detector = new MeetingDetector(settingsWith({ meetingDetectionEnabled: false }), { probePath: 'fake.exe' })
    const finished = vi.fn()
    detector.on('meetingFinished', finished)
    detector._applySample(true, ['audio:wemeetapp'])
    detector._applySample(true, ['audio:wemeetapp'])
    expect(detector.isInMeeting).toBe(true)

    detector.stop()
    expect(detector.isInMeeting).toBe(false)
    expect(finished).toHaveBeenCalledTimes(1)
  })

  it('parses probe output and becomes active', async () => {
    const execFileFake = (path, args, options, callback) => {
      callback(null, JSON.stringify(probe({ renderActive: ['wemeetapp'] })))
    }
    const detector = new MeetingDetector(settingsWith({ meetingDetectionInterval: 60000 }), {
      probePath: 'fake.exe',
      execFile: execFileFake
    })
    const started = vi.fn()
    detector.on('meetingStarted', started)

    await detector._tick()
    expect(detector.isInMeeting).toBe(false)
    await detector._tick()
    expect(detector.isInMeeting).toBe(true)
    expect(started).toHaveBeenCalledTimes(1)
    detector.stop()
  })

  it('treats repeated probe failures as no meeting', async () => {
    const execFileFake = (path, args, options, callback) => {
      callback(new Error('boom'))
    }
    const detector = new MeetingDetector(settingsWith(), {
      probePath: 'fake.exe',
      execFile: execFileFake
    })
    await detector._tick()
    await detector._tick()
    detector._applySample(true, ['audio:wemeetapp'])
    await detector._tick()
    expect(detector.failures).toBe(3)
    expect(detector.isInMeeting).toBe(false)
    detector.stop()
  })
})
