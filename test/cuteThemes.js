import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect } from 'vitest'
import {
  CUTE_FACES, CUTE_MASCOTS, CUTE_THEME_IDS, CUTE_THEMES,
  DEFAULT_CUTE_THEME, getCuteTheme, isCuteThemeId, normalizeCuteTheme
} from '../app/utils/cuteThemes'
import { BUILTIN_BACKGROUNDS, resolveBackgroundChoice } from '../app/utils/backgrounds'
import defaultSettings from '../app/utils/defaultSettings'

describe('cute themes', function () {
  it('ships all four requested themes', function () {
    expect(CUTE_THEME_IDS).toEqual(['mochi', 'mint', 'bunny', 'cat'])
    expect(CUTE_THEMES).toHaveLength(4)
  })

  it('defaults to mochi while keeping classic selectable', function () {
    expect(normalizeCuteTheme(undefined)).toBe(DEFAULT_CUTE_THEME)
    expect(normalizeCuteTheme('unknown')).toBe('mochi')
    expect(normalizeCuteTheme('classic')).toBe('classic')
    expect(normalizeCuteTheme('bunny')).toBe('bunny')
    expect(isCuteThemeId('cat')).toBe(true)
    expect(isCuteThemeId('classic')).toBe(false)
    expect(isCuteThemeId(undefined)).toBe(false)
  })

  it('provides a mascot and face for every theme', function () {
    CUTE_THEMES.forEach(theme => {
      expect(getCuteTheme(theme.id)).toBe(theme)
      expect(CUTE_MASCOTS[theme.id]).toContain('<svg')
      expect(CUTE_FACES[theme.id]).toContain('<svg')
      expect(theme.palette).toHaveLength(4)
      expect(theme.previewBg).toMatch(/^#[0-9A-F]{6}$/i)
    })
    expect(getCuteTheme('classic')).toBeNull()
  })

  it('sets cute-friendly defaults', function () {
    expect(defaultSettings.cuteTheme).toBe('mochi')
    expect(defaultSettings.breakBackground).toBe('theme')
    expect(defaultSettings._migratedCuteTheme).toBe(false)
  })

  it('has localized theme copy for every theme in zh-CN and en', function () {
    const themes = ['mochi', 'mint', 'bunny', 'cat']
    ;['zh-CN.json', 'en.json'].forEach(file => {
      const data = JSON.parse(readFileSync(join(__dirname, '../app/locales', file), 'utf8'))
      themes.forEach(id => {
        expect(data.break.cute.themes[id].headline.length).toBeGreaterThan(0)
        expect(data.break.cute.themes[id].sub.length).toBeGreaterThan(0)
        expect(data.preferences.theme.cuteName[id].length).toBeGreaterThan(0)
        expect(data.preferences.theme.cuteDesc[id].length).toBeGreaterThan(0)
      })
      expect(data.preferences.theme.bgTheme.length).toBeGreaterThan(0)
    })
  })
})

describe('theme background choice', function () {
  it('uses the theme colour when breakBackground is theme or none', function () {
    expect(resolveBackgroundChoice('theme')).toBeNull()
    expect(resolveBackgroundChoice('none')).toBeNull()
  })

  it('keeps random wallpaper, custom images and built-in photos working', function () {
    expect(BUILTIN_BACKGROUNDS).toHaveLength(6)
    expect(BUILTIN_BACKGROUNDS.map(background => resolveBackgroundChoice(background.id)))
      .toEqual(BUILTIN_BACKGROUNDS.map(background => background.id))
    expect(resolveBackgroundChoice('random', () => 0)).toBe(BUILTIN_BACKGROUNDS[0].id)
    expect(resolveBackgroundChoice('custom')).toBe('custom')
  })
})
