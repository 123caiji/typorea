<template>
  <div
    v-show="showSideBar"
    class="side-bar"
    :style="{ width: `${finalSideBarWidth}px` }"
  >
    <div
      v-if="rightColumn === 'files'"
      class="sidebar-header"
    >
      <div
        class="sidebar-tabs"
        role="tablist"
        :aria-label="t('sideBar.tabs.label')"
      >
        <button
          type="button"
          role="tab"
          class="plain-button sidebar-tab"
          :class="{ active: sideBarView === 'files' }"
          :aria-selected="sideBarView === 'files'"
          @click="showFilesTab"
        >
          {{ t('sideBar.tabs.files') }}
        </button>
        <button
          type="button"
          role="tab"
          class="plain-button sidebar-tab"
          :class="{ active: sideBarView === 'toc' }"
          :aria-selected="sideBarView === 'toc'"
          @click="showOutlineTab"
        >
          {{ t('sideBar.tabs.outline') }}
        </button>
      </div>
      <icon-tooltip :content="t('sideBar.icons.search')">
        <button
          ref="searchButton"
          type="button"
          class="plain-button search-button"
          :aria-label="t('sideBar.icons.search')"
          @click="openSearch"
        >
          <Search aria-hidden="true" />
        </button>
      </icon-tooltip>
      <icon-tooltip :content="t('sideBar.actions.collapseSidebar')">
        <button
          type="button"
          class="plain-button collapse-button"
          :aria-label="t('sideBar.actions.collapseSidebar')"
          @click="collapseSideBar"
        >
          <DArrowLeft aria-hidden="true" />
        </button>
      </icon-tooltip>
    </div>
    <div class="sidebar-content">
      <template v-if="rightColumn === 'files'">
        <div
          v-show="sideBarView === 'files'"
          class="sidebar-pane"
        >
          <tree :tabs="tabs" />
        </div>
        <div
          v-show="sideBarView === 'toc'"
          class="sidebar-pane sidebar-outline"
        >
          <toc />
        </div>
      </template>
      <side-bar-search
        v-else
        @back="returnToFiles"
      />
    </div>
    <div class="sidebar-footer">
      <icon-tooltip :content="t('sideBar.icons.settings')">
        <button
          type="button"
          class="plain-button settings-button"
          :aria-label="t('sideBar.icons.settings')"
          @click="projectStore.OPEN_SETTING_WINDOW()"
        >
          <Setting aria-hidden="true" />
        </button>
      </icon-tooltip>
      <icon-tooltip :content="t('menu.file.addFolder')">
        <button
          type="button"
          class="plain-button add-folder-button"
          :aria-label="t('menu.file.addFolder')"
          @click="projectStore.ASK_FOR_OPEN_PROJECT()"
        >
          <Plus aria-hidden="true" />
        </button>
      </icon-tooltip>
    </div>
    <div
      ref="dragBar"
      class="drag-bar"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { useLayoutStore } from '@/store/layout'
import { useProjectStore } from '@/store/project'
import { useEditorStore } from '@/store/editor'

import { Search, Setting, Plus, DArrowLeft } from '@element-plus/icons-vue'
import { useI18n } from 'vue-i18n'
import Tree from './tree.vue'
import Toc from './toc.vue'
import SideBarSearch from './search.vue'
import IconTooltip from '@/components/iconTooltip/index.vue'
import { storeToRefs } from 'pinia'

const { t } = useI18n()
const searchButton = ref<HTMLButtonElement | null>(null)
const layoutStore = useLayoutStore()
const projectStore = useProjectStore()
const editorStore = useEditorStore()

const dragBar = ref<HTMLDivElement | null>(null)

const sideBarViewWidth = ref(280)

const { rightColumn, showSideBar, sideBarWidth, sideBarView } = storeToRefs(layoutStore)

const { tabs } = storeToRefs(editorStore)

watch(sideBarWidth, (width) => {
  sideBarViewWidth.value = Number(width)
})

const finalSideBarWidth = computed<number>(() => {
  if (!showSideBar.value) return 0
  return Math.min(layoutStore.sideBarMaximumWidth, Math.max(220, sideBarViewWidth.value))
})

let stopDragging: (() => void) | undefined

onUnmounted(() => stopDragging?.())

onMounted(() => {
  nextTick(() => {
    const dragBarEl = dragBar.value
    if (!dragBarEl) return
    let startX = 0
    let currentSideBarWidth = +sideBarWidth.value
    let startWidth = currentSideBarWidth

    sideBarViewWidth.value = currentSideBarWidth

    const mouseUpHandler = (): void => {
      document.removeEventListener('mousemove', mouseMoveHandler, false)
      document.removeEventListener('mouseup', mouseUpHandler, false)
      layoutStore.SET_SIDE_BAR_WIDTH(currentSideBarWidth)
    }

    const mouseMoveHandler = (event: MouseEvent): void => {
      const offset = event.clientX - startX
      currentSideBarWidth = startWidth + offset
      sideBarViewWidth.value = currentSideBarWidth
    }

    const mouseDownHandler = (event: MouseEvent): void => {
      startX = event.clientX
      startWidth = +sideBarWidth.value
      document.addEventListener('mousemove', mouseMoveHandler, false)
      document.addEventListener('mouseup', mouseUpHandler, false)
    }

    dragBarEl.addEventListener('mousedown', mouseDownHandler, false)
    stopDragging = () => {
      dragBarEl.removeEventListener('mousedown', mouseDownHandler, false)
      document.removeEventListener('mousemove', mouseMoveHandler, false)
      document.removeEventListener('mouseup', mouseUpHandler, false)
    }
  })
})

const showFilesTab = (): void => {
  layoutStore.SET_SIDE_BAR_VIEW('files')
}

const showOutlineTab = (): void => {
  layoutStore.SET_SIDE_BAR_VIEW('toc')
}

const collapseSideBar = (): void => {
  layoutStore.SET_LAYOUT({ showSideBar: false })
  layoutStore.DISPATCH_LAYOUT_MENU_ITEMS()
}

const openSearch = (): void => {
  layoutStore.SET_LAYOUT({ rightColumn: 'search' })
}

const returnToFiles = (restoreFocus = true): void => {
  layoutStore.SET_LAYOUT({ rightColumn: 'files' })
  if (restoreFocus) nextTick(() => searchButton.value?.focus())
}
</script>

<style scoped>
.side-bar {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  width: 280px;
  height: 100vh;
  min-width: 220px;
  padding-top: 32px;
  box-sizing: border-box;
  position: relative;
  color: var(--sideBarColor);
  user-select: none;
  background: var(--sideBarBgColor);
  border-right: 1px solid var(--itemBgColor);
}

.sidebar-header,
.sidebar-footer {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  padding: 4px 8px;
  -webkit-app-region: no-drag;
}

.add-folder-button {
  margin-left: auto;
}

.sidebar-title {
  flex: 1;
  padding-left: 7px;
  font-size: 13px;
}

.sidebar-header button,
.sidebar-footer button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 4px;
  color: var(--sideBarIconColor);
}

.sidebar-header button:hover,
.sidebar-footer button:hover {
  background: var(--sideBarItemHoverBgColor);
}

.sidebar-header svg,
.sidebar-footer svg {
  width: 18px;
  height: 18px;
}

.sidebar-content {
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.drag-bar {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  height: 100%;
  width: 3px;
  cursor: col-resize;
  -webkit-app-region: no-drag;
}

.drag-bar:hover {
  border-right: 2px solid var(--iconColor);
}

.sidebar-tabs {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.collapse-button {
  flex: 0 0 28px;
  color: var(--sideBarTextColor);
}

.collapse-button:hover {
  color: var(--sideBarColor);
}

.sidebar-tab {
  flex: 1 1 0;
  min-width: 0;
  height: 28px;
  padding: 0 8px;
  overflow: hidden;
  border-radius: 8px;
  font-size: 12.5px;
  font-weight: 600;
  line-height: 28px;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: var(--sideBarTextColor);
  transition:
    background-color 0.15s ease,
    color 0.15s ease;
}

.sidebar-tab:hover {
  color: var(--sideBarColor);
  background: var(--sideBarItemHoverBgColor);
}

.sidebar-tab.active {
  color: var(--themeColor);
  background: var(--sideBarItemHoverBgColor);
}

.sidebar-pane {
  height: 100%;
  min-height: 0;
  overflow: hidden;
}

.sidebar-outline {
  overflow: auto;
  padding: 2px 0 8px;
}

.sidebar-outline :deep(.side-bar-toc) {
  padding: 0 2px;
}
</style>
