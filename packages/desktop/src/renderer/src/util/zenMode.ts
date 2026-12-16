import { useLayoutStore } from '@/store/layout'
import { usePreferencesStore } from '@/store/preferences'

interface ZenSnapshot {
  showSideBar: boolean
  showTabBar: boolean
  focus: boolean
}

let snapshot: ZenSnapshot | null = null

/** Whether the Typora-style "zen" (minimal focus) preset is currently active. */
export const isZenModeActive = (): boolean => snapshot !== null

/**
 * Toggle Typorea's minimal focus preset:
 * hide the sidebar and tab bar, enable focus mode; toggling again restores the
 * previous layout and focus state.
 */
export const toggleZenMode = (): boolean => {
  const layout = useLayoutStore()
  const preferences = usePreferencesStore()

  if (snapshot) {
    const previous = snapshot
    snapshot = null
    layout.SET_LAYOUT({ showSideBar: previous.showSideBar, showTabBar: previous.showTabBar })
    preferences.SET_MODE({ type: 'focus', checked: previous.focus })
    layout.DISPATCH_LAYOUT_MENU_ITEMS()
    return false
  }

  snapshot = {
    showSideBar: layout.showSideBar,
    showTabBar: layout.showTabBar,
    focus: preferences.focus
  }
  layout.SET_LAYOUT({ showSideBar: false, showTabBar: false })
  preferences.SET_MODE({ type: 'focus', checked: true })
  layout.DISPATCH_LAYOUT_MENU_ITEMS()
  return true
}
