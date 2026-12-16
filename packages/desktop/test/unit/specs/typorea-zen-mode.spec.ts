import { beforeEach, describe, expect, it, vi } from 'vitest'

const layout = {
  showSideBar: true,
  showTabBar: true,
  SET_LAYOUT: vi.fn(),
  DISPATCH_LAYOUT_MENU_ITEMS: vi.fn()
}

const preferences = {
  focus: false,
  SET_MODE: vi.fn()
}

vi.mock('@/store/layout', () => ({ useLayoutStore: () => layout }))
vi.mock('@/store/preferences', () => ({ usePreferencesStore: () => preferences }))

import { isZenModeActive, toggleZenMode } from '@/util/zenMode'

describe('Typorea zen mode', () => {
  beforeEach(() => {
    // Ensure we always start from a non-zen state.
    while (isZenModeActive()) toggleZenMode()
    layout.showSideBar = true
    layout.showTabBar = true
    preferences.focus = false
    layout.SET_LAYOUT.mockReset()
    layout.DISPATCH_LAYOUT_MENU_ITEMS.mockReset()
    preferences.SET_MODE.mockReset()
  })

  it('hides sidebar/tab bar and enables focus mode on enter', () => {
    const active = toggleZenMode()

    expect(active).toBe(true)
    expect(isZenModeActive()).toBe(true)
    expect(layout.SET_LAYOUT).toHaveBeenCalledWith({ showSideBar: false, showTabBar: false })
    expect(preferences.SET_MODE).toHaveBeenCalledWith({ type: 'focus', checked: true })
    expect(layout.DISPATCH_LAYOUT_MENU_ITEMS).toHaveBeenCalledTimes(1)
  })

  it('restores the previous layout and focus state on exit', () => {
    layout.showSideBar = true
    layout.showTabBar = false
    preferences.focus = false
    toggleZenMode()

    // simulate the layout store applying SET_LAYOUT
    layout.showSideBar = false
    layout.showTabBar = false
    preferences.focus = true

    const active = toggleZenMode()
    expect(active).toBe(false)
    expect(isZenModeActive()).toBe(false)
    expect(layout.SET_LAYOUT).toHaveBeenLastCalledWith({ showSideBar: true, showTabBar: false })
    expect(preferences.SET_MODE).toHaveBeenLastCalledWith({ type: 'focus', checked: false })
  })

  it('restores focus mode if it was already enabled before entering', () => {
    preferences.focus = true
    toggleZenMode()
    preferences.focus = true
    toggleZenMode()
    expect(preferences.SET_MODE).toHaveBeenLastCalledWith({ type: 'focus', checked: true })
  })
})
