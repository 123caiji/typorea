import { beforeEach, describe, expect, it } from 'vitest'
import {
  WALLPAPER_STYLE_ID,
  applyWallpaper,
  buildWallpaperCss,
  toWallpaperUrl
} from '@/util/wallpaper'

const styleEl = () => document.querySelector(`#${WALLPAPER_STYLE_ID}`) as HTMLStyleElement | null

describe('Typorea wallpaper', () => {
  beforeEach(() => {
    document.head.innerHTML = ''
  })

  describe('toWallpaperUrl', () => {
    it('keeps https and data URLs', () => {
      expect(toWallpaperUrl('https://example.com/a.png')).toBe('https://example.com/a.png')
      expect(toWallpaperUrl('data:image/png;base64,AAAA')).toBe('data:image/png;base64,AAAA')
    })

    it('turns a Windows absolute path into a file:// URL', () => {
      expect(toWallpaperUrl('D:\\pics\\bg.png')).toBe('file:///D:/pics/bg.png')
    })

    it('encodes spaces for local paths', () => {
      expect(toWallpaperUrl('C:\\my pics\\bg.png')).toBe('file:///C:/my%20pics/bg.png')
    })

    it('returns empty for blank input', () => {
      expect(toWallpaperUrl('   ')).toBe('')
    })
  })

  describe('buildWallpaperCss', () => {
    it('returns empty string when no image is configured', () => {
      expect(buildWallpaperCss({ image: '', opacity: 45, blur: 0, dim: 30 })).toBe('')
    })

    it('emits the image layer, opacity, blur and dim overlay', () => {
      const css = buildWallpaperCss({
        image: 'D:\\pics\\bg.png',
        opacity: 60,
        blur: 8,
        dim: 25,
        isDark: true
      })
      expect(css).toContain('--typorea-wallpaper-image: url("file:///D:/pics/bg.png")')
      expect(css).toContain('opacity: 0.6;')
      expect(css).toContain('filter: blur(8px);')
      expect(css).toContain('rgba(0, 0, 0, 0.25)')
      expect(css).toContain('z-index: -2')
    })

    it('uses a light overlay for light themes', () => {
      const css = buildWallpaperCss({
        image: 'https://example.com/a.png',
        opacity: 45,
        blur: 0,
        dim: 30,
        isDark: false
      })
      expect(css).toContain('rgba(255, 255, 255, 0.3)')
    })

    it('clamps out-of-range numbers', () => {
      const css = buildWallpaperCss({
        image: 'https://example.com/a.png',
        opacity: 900,
        blur: -5,
        dim: 999
      })
      expect(css).toContain('opacity: 1;')
      expect(css).toContain('filter: blur(0px);')
      expect(css).toContain('rgba(255, 255, 255, 1)')
    })

    it('makes editor chrome transparent so the wallpaper shows through', () => {
      const css = buildWallpaperCss({
        image: 'https://example.com/a.png',
        opacity: 45,
        blur: 0,
        dim: 30
      })
      expect(css).toContain('#app .editor-with-tabs')
      expect(css).toContain('background: transparent !important;')
    })
  })

  describe('applyWallpaper', () => {
    it('creates a single style element and updates it in place', () => {
      applyWallpaper({ image: 'https://example.com/a.png', opacity: 45, blur: 0, dim: 30 })
      applyWallpaper({ image: 'https://example.com/b.png', opacity: 50, blur: 4, dim: 20 })

      expect(document.querySelectorAll(`#${WALLPAPER_STYLE_ID}`)).toHaveLength(1)
      expect(styleEl()?.innerHTML).toContain('b.png')
      expect(styleEl()?.innerHTML).not.toContain('a.png')
    })

    it('removes the style element when the wallpaper is cleared', () => {
      applyWallpaper({ image: 'https://example.com/a.png', opacity: 45, blur: 0, dim: 30 })
      expect(styleEl()).not.toBeNull()

      applyWallpaper({ image: '', opacity: 45, blur: 0, dim: 30 })
      expect(styleEl()).toBeNull()
    })
  })
})
