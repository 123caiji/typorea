import { describe, expect, it } from 'vitest'
import { isDarkThemeId, getThemeBackgroundColor } from 'common/theme'
import { themes, themeLabel } from '@/prefComponents/theme/config'

const NEW_THEMES = ['midnight-neon', 'aurora-night', 'sakura-light'] as const

describe('Typorea built-in themes', () => {
  it('registers all new themes in the theme picker config', () => {
    const names = themes.map((t) => t.name)
    for (const name of NEW_THEMES) expect(names).toContain(name)
  })

  it('classifies dark vs light themes', () => {
    expect(isDarkThemeId('midnight-neon')).toBe(true)
    expect(isDarkThemeId('aurora-night')).toBe(true)
    expect(isDarkThemeId('sakura-light')).toBe(false)
  })

  it('provides startup background colors for the new themes', () => {
    expect(getThemeBackgroundColor('midnight-neon')).toBe('#0b1020')
    expect(getThemeBackgroundColor('aurora-night')).toBe('#0c1020')
    expect(getThemeBackgroundColor('sakura-light')).toBe('#fff7fa')
  })

  it('labels the new themes', () => {
    expect(themeLabel('midnight-neon')).toBe('Midnight Neon')
    expect(themeLabel('aurora-night')).toBe('Aurora Night')
    expect(themeLabel('sakura-light')).toBe('Sakura Light')
  })
})
