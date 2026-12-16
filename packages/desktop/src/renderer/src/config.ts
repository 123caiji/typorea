export const PATH_SEPARATOR: string = window.path.sep

export const THEME_STYLE_ID = 'ag-theme'
export const COMMON_STYLE_ID = 'ag-common-style'

export const DEFAULT_EDITOR_FONT_FAMILY =
  'Inter, "Segoe UI", "PingFang SC", "Microsoft YaHei UI", "Noto Sans SC", "Helvetica Neue", Arial, sans-serif, "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji"'
export const DEFAULT_CODE_FONT_FAMILY =
  'Consolas, "Cascadia Code", "JetBrains Mono", "DejaVu Sans Mono", "Source Code Pro", "Microsoft YaHei UI", "PingFang SC", monospace'
export const DEFAULT_STYLE = Object.freeze({
  codeFontFamily: DEFAULT_CODE_FONT_FAMILY,
  codeFontSize: '14px',
  hideScrollbar: false,
  theme: 'light'
})

export { railscastsThemes, oneDarkThemes } from '../../common/theme'
