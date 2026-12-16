import { localPathToFileUrl } from './fileUrl'

export interface WallpaperOptions {
  /** Local absolute path or URL. Empty / whitespace disables the wallpaper. */
  image: string
  /** 0-100 */
  opacity: number
  /** 0-40 px */
  blur: number
  /** 0-100 overlay dim */
  dim: number
  isDark?: boolean
}

export const WALLPAPER_STYLE_ID = 'typorea-wallpaper-style'

const clamp = (value: number, min: number, max: number): number => {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

/**
 * Turn a user supplied local path / URL into a CSS-safe wallpaper URL.
 * Remote URLs, data: and file: URLs are kept as-is; local paths become file:///.
 */
export const toWallpaperUrl = (image: string): string => {
  const raw = (image || '').trim()
  if (!raw) return ''
  if (/^(?:https?:|data:|file:)/i.test(raw)) {
    return raw.replace(/"/g, '%22').replace(/\s/g, '%20')
  }
  // Windows drive absolute, UNC or POSIX absolute path → file:// URL.
  return localPathToFileUrl(raw).replace(/"/g, '%22').replace(/\s/g, '%20')
}

/**
 * Build the CSS that applies the custom wallpaper on top of any theme.
 * Returns an empty string when no image is configured.
 */
export const buildWallpaperCss = (options: WallpaperOptions): string => {
  const url = toWallpaperUrl(options.image)
  if (!url) return ''

  const opacity = clamp(options.opacity, 0, 100) / 100
  const blur = clamp(options.blur, 0, 40)
  const dim = clamp(options.dim, 0, 100) / 100
  const overlay = options.isDark
    ? `rgba(0, 0, 0, ${dim})`
    : `rgba(255, 255, 255, ${dim})`

  return `
:root { --typorea-wallpaper-image: url("${url}"); }
html, body { background: transparent !important; }
body::before {
  content: '';
  position: fixed;
  inset: 0;
  z-index: -2;
  pointer-events: none;
  background-image: var(--typorea-wallpaper-image);
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  opacity: ${opacity};
  filter: blur(${blur}px);
  transform: scale(${blur > 0 ? 1.06 : 1});
}
body::after {
  content: '';
  position: fixed;
  inset: 0;
  z-index: -1;
  pointer-events: none;
  background: ${overlay};
}
#app .editor-container,
#app .editor-middle,
#app .editor-with-tabs,
#app .editor-wrapper,
#app .editor-component,
#app .editor-placeholder,
#app .mu-container {
  background: transparent !important;
}
#app .title-bar,
#app .side-bar {
  background: color-mix(in srgb, var(--editorBgColor) 72%, transparent) !important;
  backdrop-filter: blur(16px);
}
`.trim()
}

/** Create / update (or remove) the wallpaper style element. Safe to call repeatedly. */
export const applyWallpaper = (options: WallpaperOptions): void => {
  const css = buildWallpaperCss(options)
  let styleEle = document.querySelector(`#${WALLPAPER_STYLE_ID}`) as HTMLStyleElement | null
  if (!css) {
    styleEle?.remove()
    return
  }
  if (!styleEle) {
    styleEle = document.createElement('style')
    styleEle.id = WALLPAPER_STYLE_ID
    document.head.appendChild(styleEle)
  }
  styleEle.innerHTML = css
}
