# Typorea 升级说明（图片工作流 · 专注模式 · 主题壁纸）

本轮在 Typorea（MarkText MIT 开源二次开发）上补齐了面向日常写作的四大块能力：
**图片工作流（插入 / 预览 / 上传 / 资源整理）、极简专注模式、多套炫酷主题、自定义背景壁纸**。
所有改动都跑通了类型检查与生产构建，并新增了自动化测试。

---

## 1. 图片工作流（本地 assets 相对路径）

### 1.1 新的默认行为

新安装的默认图片插入行为已改为 **本地 assets 相对路径**：

| 偏好项 | 默认值 | 说明 |
|---|---|---|
| `imageInsertAction` | `folder` | 插入图片时保存到本地文件夹，而不是仅引用原路径 |
| `imagePreferRelativeDirectory` | `true` | 保存到文档旁的相对目录 |
| `imageRelativeDirectoryBase` | `file` | 相对文档所在目录 |
| `imageRelativeDirectoryName` | `assets` | 资源目录名 |

效果：粘贴截图 / 拖入图片 / 菜单插入图片时，图片会按内容哈希去重保存到 `文档同目录/assets/`，
Markdown 中写入 `assets/xxx.png` 这样的相对路径，移动整个文件夹也不会断图。

> 旧的个人配置不会被强行改写；可在「偏好设置 → 图片」中调整回你想要的组合。

### 1.2 插入方式

- **粘贴**：截图/图片文件直接 `Ctrl+V`
- **拖拽**：把图片拖进编辑区
- **菜单 / 命令**：`格式 → 插入图片`（快捷键 `Ctrl+Shift+I`）
- **命令面板**：`Ctrl+Shift+P` 搜索「插入图片」

### 1.3 预览

- 图片使用现有 muya 渲染管线；相对路径由 `window.DIRNAME` 解析为本地 `file://` URL。
- 加载失败会进入既有的 `.mu-image-fail` 失败态（不会破坏文档排版）；`视图 → 重新加载图片`（`F5`）可强制刷新缓存。
- 资源整理完成后会自动刷新编辑器内容与目录（TOC）。

### 1.4 上传

- 若在偏好设置中选择 `上传`，沿用现有上传器：**PicGo** 或 **自定义 CLI 脚本**（`图片 → 上传器`）。
- 当上传器未安装或执行失败时，会提示错误并降级回本地 assets 流程（不会丢图）。
- 本轮未改动上传器协议；`上传` 与本地 `assets` 是并行可选项。

### 1.5 资源整理（新增）

**入口**：菜单 `格式 → 整理图片资源（assets）`，或命令面板搜索「整理图片资源到 assets 目录」。

**行为**（`src/renderer/src/util/imageOrganizer.ts`，纯逻辑、可单测）：

1. 扫描当前文档中的内联 Markdown 图片 `![alt](src "title")`；
   **自动跳过**围栏代码块与行内代码里的示例。
2. 跳过 `http(s)://`、`data:` 等远程/内联资源；跳过已在 `assets/` 内的图片。
3. 本地相对/绝对路径（含 `file://` URL）→ 复制到 `文档目录/assets/`；
   - 文件名自动清洗：空格→`-`、去除 `:*?"<>|` 等路径非法字符、扩展名小写；
   - 重名冲突自动加 `-1`、`-2` 后缀，不覆盖已有文件；
   - 不删除源文件（安全）。
4. 自动把 Markdown 中对应链接改写为 `assets/文件名` 相对路径；
   以**单次撤销步骤**（`replaceContent`）应用，可 `Ctrl+Z` 撤销，并走正常保存/自动保存流程。
5. 结果通知会汇总：复制数量、已在 assets 数量、跳过远程数量、缺失图片列表、assets 中未引用图片数量
   （未引用仅报告，不删除）。
6. 未保存的新文档 / 只读文档会给出明确提示。

**安全边界**：不删除任何文件、不越过 `assets/` 目录、不处理代码块示例。

### 1.6 复制为 Markdown（新增）

**入口**：
- 菜单 `编辑 → 复制为 Markdown`（原生菜单 `mt::editor-edit-action` `copyAsMarkdown`）
- **编辑区右键菜单**：`复制为 Markdown`
- **阅读模式右键菜单**：`复制为 Markdown`（有选区时可用）
- 命令标识：`edit.copy-as-markdown`（已注册到主进程 CommandManager；快捷键默认留空，可自定义）

**行为**：复制**选区对应的 Markdown 源码**（标题 `#`、粗体 `**`、行内代码反引号、
列表 `-`、图片 `![alt](src)` 等完整语法），而不是所见即所得的富文本/纯文本。
底层复用 muya 的 `copyAsMarkdown()`（与 `copyAsRich` / `copyAsHtml` 同一套剪贴板管线）。

**同时补齐**：设置搜索注册表新增壁纸 4 项（`backgroundImage` / `backgroundImageOpacity` /
`backgroundImageBlur` / `backgroundImageDim`，含 wallpaper/background/壁纸/透明度/模糊/蒙层等别名），
偏好设置搜索现在能直接定位并滚动到对应壁纸控件。

---

## 2. 极简专注模式（Typora 风格）

**入口**：菜单 `视图 → 极简专注模式`，或命令面板「切换极简专注模式」。
**快捷键**：Windows `Ctrl+Shift+Z`；Linux `Ctrl+Shift+Alt+Z`；macOS `Command+Shift+Option+Z`。

**行为**（`src/renderer/src/util/zenMode.ts`）：

- 开启：隐藏侧边栏 + 隐藏标签栏 + 开启专注模式（聚焦当前段落）。
- 再次触发：恢复进入前的侧边栏/标签栏/专注状态。
- 不改变文档内容，入口状态由窗口布局状态机记录。

---

## 3. 多套炫酷内置主题

新增 3 套主题（可在 `偏好设置 → 外观` 或 `主题` 菜单中选择）：

| 主题 | 类型 | 主色 | 风格 |
|---|---|---|---|
| `midnight-neon` | 深色 | `#7c9cff` 霓虹蓝 | 午夜蓝黑底 + 紫/青/橙霓虹标题色 |
| `aurora-night` | 深色 | `#34d399` 极光绿 | 深青底 + 翡翠/极光渐变色系 |
| `sakura-light` | 浅色 | `#e05c8d` 樱花粉 | 奶油粉白底 + 樱花/梅子色标题 |

每个主题都配套了独立的 Prism.js 语法高亮配色（`assets/themes/prismjs/*.theme.css`），
并已注册到：
- 主题加载器 `util/themeColor.ts` / `util/theme.ts`
- 暗色判定与窗口启动底色 `common/theme.ts`
- 主题选择器 `prefComponents/theme/config.ts`
- 菜单 `main/menu/templates/theme.ts`

---

## 4. 自定义背景壁纸（与任意主题组合）

**入口**：`偏好设置 → 外观 → 背景壁纸`。

| 偏好键 | 类型 | 默认 | 含义 |
|---|---|---|---|
| `backgroundImage` | string | `''` | 本地图片绝对路径或 `https://` 图片 URL（留空关闭） |
| `backgroundImageOpacity` | number 0-100 | `45` | 图片层透明度 |
| `backgroundImageBlur` | number 0-40 | `0` | 图片模糊（px） |
| `backgroundImageDim` | number 0-100 | `30` | 为可读性加的蒙层（深色主题黑蒙层 / 浅色主题白蒙层） |

- 支持点击 **选择图片**（调用系统图片选择器）或直接粘贴路径/URL。
- 壁纸通过独立 `<style id="typorea-wallpaper-style">` 叠加在**当前主题之上**，不修改主题变量；
  切换主题/透明度/模糊/蒙层即时生效。
- 编辑器容器透明化 + 标题栏/侧栏毛玻璃（`backdrop-filter`），保证文字可读。
- 实现：`src/renderer/src/util/wallpaper.ts`（纯函数 `buildWallpaperCss`）+ `pages/app.vue` 监听应用。

> 提示：换一张适合配色的壁纸 + 30~50 透明度 + 10 左右模糊，观感最佳。

---

## 5. 验证记录

| 项目 | 结果 |
|---|---|
| `pnpm typecheck` | ✅ 0 errors |
| `pnpm build` | ✅ 构建成功（产物在 `packages/desktop/out/`） |
| 新增单元测试（3 文件 / 22 个用例） | ✅ 22 passed |
| 主题产物关键字核对 | ✅ `0b1020` / `aurora` / `midnight` / `sakura` 等进入构建产物 |
| 偏好 schema 校验 | ✅ 新键均通过 `PreferenceFile` 校验（类型/范围合法） |
| Copy as Markdown 实测（Playwright Electron） | ✅ 全选后触发 `copyAsMarkdown`，剪贴板为完整 Markdown 源码（标题/加粗/行内代码/列表/图片均正确） |

### 测试覆盖（4 文件 / 25 个用例，全部通过）

- `test/unit/specs/typorea-wallpaper.spec.ts`：URL 转换、CSS 生成、透明度/模糊/蒙层边界、样式元素复用/清除。
- `test/unit/specs/typorea-image-organizer.spec.ts`：图片解析（含代码块跳过）、文件名清洗、复制/重写/冲突/缺失/未引用统计、file:// 处理。
- `test/unit/specs/typorea-themes.spec.ts`：新主题注册、深浅判定、启动底色、标签名。
- `test/unit/specs/typorea-zen-mode.spec.ts`：极简专注模式进入/恢复布局与专注状态。

### 真实 GUI 实测（Playwright + Electron）

- 启动成功：窗口标题 `Untitled-1 - Typorea`，Electron 45 / Chrome 156，5 个进程正常响应。
- 主题切换实测：切到 `midnight-neon` 后 `#ag-theme` 样式含 `#7c9cff`、`body.dark` 生效，CSS 变量同步。
- 壁纸实测：设置本地 PNG + 透明度 55 / 模糊 6 / 蒙层 40 后注入 `#typorea-wallpaper-style`，
  包含 `file:///` 地址与对应数值；清除后样式节点移除。
- 图片整理实测：打开含 `images/a.png`、`<images/b.png>`、远程图、缺失图的 `note.md`，
  触发 `image.organize` 后 Markdown 变为 `assets/a.png` / `assets/b.png`（标题保留、远程/缺失不变），
  `assets/` 目录真实生成 `a.png`、`b.png`，文档进入未保存状态（等待 Ctrl+S / 自动保存）。
- 极简专注实测：触发 `view.zen-mode` 后 `focus=true`，再次触发恢复 `focus=false`。

---

## 5.1 启动稳定性：原生模块优雅降级

`ced`（编码检测）、`native-keymap`（键盘布局）、`keytar`（凭据存储）这三个原生模块在
没有 Visual Studio C++ Build Tools 时无法编译，原版会在启动阶段直接抛错退出。
现在三者均改为**懒加载 + try/catch 降级**：

- `ced` 不可用 → 跳过自动编码检测，回退 UTF-8（可手动选编码）；不影响编辑/预览。
- `native-keymap` 不可用 → 使用空 keymap + 占位布局；快捷键仍走 Electron accelerator。
- `keytar` 不可用 → 跳过安全凭据读写并记录警告（当前加密键列表为空）。

装上 Build Tools 后装回原生模块即可自动恢复原生能力（无需改代码）。

---

## 6. 开发 / 使用命令

```bash
pnpm install --ignore-scripts   # 本机缺少 C++ 构建工具时的安装方式
pnpm typecheck                  # 类型检查
pnpm build                      # 生产构建（electron-vite）
pnpm --filter typorea test:unit # 单元测试
```

> 说明：`native-keymap` / `ced` 原生模块需要 Visual Studio C++ Build Tools；
> 安装 VS 2022 Build Tools 后执行 `pnpm rebuild-native` 即可启用原生功能（自动检测编码、原生快捷键映射）。
> 这不影响编辑、预览、图片工作流与主题壁纸。

---

## 7. 视觉改版与品牌图标（2026-12-16 迭代）

### 7.1 全新品牌图标 / Logo
- 手绘 SVG 源：`packages/desktop/build/icons/typorea.svg`（深色极光圆角底 + 白色 T 字形 + 光标点）
  与 `md.svg`（白纸折角 + 渐变 T 的 Markdown 文件图标）。
- 全量替换：`build/icons/{16..512}x*/marktext.png|md.png`、`icon.png/ico/icns`、`md.ico/icns`、
  `static/icon.*`、`logo-96px.png`、`logo-small.png`、关于页 `assets/images/logo.png`、`docs/assets/logo-small.png`。
- Windows 窗口图标：`main/windows/editor.ts` 与 `setting.ts` 对非 macOS 设置 `static/icon.ico`；
  Linux 使用 `logo-96px.png`。
- 未保存文档的标题栏占位由 `MarkText` 改为 `Typorea`；`renderer/index.html` 的 `<title>` 改为 `Typorea`。

### 7.2 默认浅色主题重做（`light`）
- 色板：强调色 `#5b6cff`（靛蓝）、编辑区 `#fbfcff`、侧栏 `#f3f6fc`、标题 `#111827`、
  正文 `#2f3646`、边框 `#e5eaf3`、代码块 `#f2f5fc / #334155`。
- **关键修复**：`light` 分支此前只设置了 `--link-color` 与 `--blockquote-border-color`，没有把桌面端变量映射到
  muya 的 kebab-case 变量（`--editor-color`、`--code-block-bg-color` 等），导致默认浅色下正文/代码块仍是 muya
  内置旧色（#4d4d4d / 3% 灰底）。现已在 `util/theme.ts` 的 `case 'light'` 注入完整映射。

### 7.3 默认深色主题重做（`dark`）
- 深板岩底 `#0f1420`、侧栏 `#0b101b`、浮层 `#172033`、强调色 `#8b9cff`、标题 `#f1f6ff`、
  代码块 `#172033 / #e6ebf7`、边框 `rgba(228,234,246,.13)`。
- 启动底色映射同步更新（`common/theme.ts`）。

### 7.4 全局内容与界面打磨（`assets/styles/typorea.css`）
- 标题：收紧字距、统一 700 字重、优化级差；`h2` 增加细分隔线。
- 代码/数学/图表块：12px 圆角卡片、细边框、柔和投影、1.7 行高；行内代码改为 6px 圆角胶囊。
- 引用：淡色底 + 3px 圆角强调条；表格表头淡色底；图片 10px 圆角；图表预览卡片化。
- 侧栏/大纲：`#f3f6fc` 底、加粗小标题、目录行 32px 高 + 8px 圆角、当前项高亮/加粗；
  大纲面板展开使用同色系背景。
- 滚动条改为细圆角样式。

### 7.5 默认字体与排版
- 编辑器字体栈：`Inter, Segoe UI, PingFang SC, Microsoft YaHei UI, Noto Sans SC, ...`；默认 `Segoe UI`。
- 代码字体栈：`Consolas, Cascadia Code, JetBrains Mono, DejaVu Sans Mono, ...`；默认 `Consolas`。
- 默认行高 1.6 → **1.7**（`static/preference.json`、schema、store 默认一致）。

### 7.6 图表（Mermaid）观感
- `packages/muya/src/utils/diagram/mermaid.ts` 初始化增加：
  `themeVariables.fontFamily`、`fontSize: 14px`；`flowchart: { curve: 'basis', padding: 14 }`，
  连线更顺滑、间距更舒展；图表容器卡片化。

### 7.7 打包修复（Windows）
- 打包版需先生成 `.min.json` 语言包：`pnpm minify-locales`（同时补齐了 12 个语言缺失的 29 个新 key；
  修复品牌化时被误改的 `menu.typorea.*` → `menu.marktext.*` key，locale 校验 0 失配）。
- `packages/desktop/package.json` 的 `optionalDependencies` 增加 `@vscode/ripgrep-*` 平台包，
  避免 `@vscode/ripgrep` 在打包环境加载时因找不到平台二进制抛错导致 Electron 报错对话框。
- 已构建并部署 Windows 解压版到 `D://software//ty//Typora`（旧版备份在
  `D://software//ty//Typora_旧版MarkText备份_20261216`），并保留/迁移旧用户数据与最近文档。


---

## 8. 留白修复 · 文件/大纲双标签侧栏 · .md 文件关联图标（2026-12-16 二次迭代）

### 8.1 编辑器底部整屏空白修复
- 根因：`editor.vue` 的基础样式给 `.mu-container` 设了 `padding-bottom: 100vh`（整整一屏），
  滚到文末时正文结束于视口顶部、下方出现一整页空白。
- 修复：
  - `.editor-component .mu-container { padding-bottom: 64px; }`。
  - `scrollToCords` 恢复滚动前先清掉上个文档遗留的内联 `paddingBottom`；按需临时 padding 的
    基准确认值同步改为 64px。
  - `handleResetPaddingBottom` 修复错误元素（原来写 `container.style.paddingBottom`，实际 padding 在
    `container.firstElementChild` 上），并增加「稳定后钳制」：大文档尚未渲染完时保留缓冲；
    `ResizeObserver` 停止 400ms 后仍超过真实最大滚动位置（例如旧版 100vh padding 留下的大 scrollTop），
    则移除临时 padding 并把滚动位置 `scrollTop` 钳回真实文末，同时持久化新位置，不留空白页。

### 8.2 Typora 风格单栏「文件 / 大纲」双标签
- `store/layout.ts`：新增 `sideBarView: 'files' | 'toc'` 与 `SET_SIDE_BAR_VIEW()`；
  `showToc` 改为计算属性（`showSideBar && rightColumn==='files' && sideBarView==='toc'`）。
  `TOGGLE_LAYOUT_ENTRY('showToc')` 语义改为：显示 / 收起侧栏的「大纲」标签（默认切到 files），
  菜单 `视图 → 显示大纲`（Ctrl+K）与侧栏标签保持同步勾选；`Ctrl+J` 仍是开关侧栏。
- 默认布局：`outline.visible` 默认 `false`；旧状态若 outline 可见而 sidebar 隐藏，迁移为
  **侧栏展开 + 文件标签**（用户选择默认视图=文件目录）。
- `editorWithTabs/index.vue` 移除常驻 `<document-outline />`；`sideBar/index.vue` 头部改为
  「文件 / 大纲」分段标签（各占一半宽、不换行）+ 搜索按钮；内容区按标签显示 `<tree>` 或 `<toc>`；
  大纲面板不再独立占列，空白/重合消除。
- 文案：`sideBar.tabs.{label,files,outline}`、`sideBar.toc.title=大纲/Outline`、
  `menu.view.toggleTableOfContents=显示大纲/Show Outline`、`commands.view.toggleToc=切换大纲/Toggle Outline`；
  其他 12 个语言补齐新 key（英文回退），`pnpm minify-locales` 0 mismatch。
- 单测：`window-recovery-layout.spec.ts` 更新默认 `showToc=false` 并新增 2 条侧栏标签/迁移/切换测试；
  `window-recovery-outline.spec.ts` 适配 `SET_SIDE_BAR_VIEW('toc')`。

### 8.3 Windows `.md` 文件关联图标修复（部署机）
- Explorer 的 `.md` 关联 ProgId 为 `MarkText.Markdown`；原 `DefaultIcon = D://software//ty//Typora//marktext.exe,0`
  （旧 MarkText 图标被 Windows 缓存）且 `shell\open\command` 指向 marktext.exe。
- 部署目录新增独立文件图标副本 `resources/icons/typorea-markdown.ico`（来自新 `md.ico`：白纸折角 + 渐变 T），
  在 `HKCU\Software\Classes\MarkText.Markdown\DefaultIcon` 写入
  `D://software//ty//Typora//resources//icons//typorea-markdown.ico,0`（新路径绕过旧缓存），
  `shell\open\command` 改为 `"D://software//ty//Typora//Typorea.exe" "%1"`；合并视图 `HKCR` 已确认生效。
- 仓库内 `electron-builder.yml` 的 `fileAssociations.icon: icons/md.ico` 仍使用新生成的 `md.ico`，新安装包自动正确。

### 8.4 验证
| 项目 | 结果 |
|---|---|
| `pnpm typecheck` | ✅ 通过 |
| `pnpm build` | ✅ 通过（main/preload/renderer） |
| 布局单测 | ✅ window-recovery-layout（含新增 2 条）、window-recovery-outline、window-layout-storage 全部通过（storage 单独重跑 1 passed，首跑因冷启动超过 5s 超时） |
| 真实文档空白实测 | ✅ `.mu-container` padding-bottom=64px；scrollHeight=1468、clientHeight=706、maxScrollTop=762.4；滚到底正文末尾距编辑器底 64px（修复前 738px 空白） |
| 侧栏双标签实测 | ✅ 侧栏宽 280px，标签「文件」「大纲」各 112px、单行不换行；默认文件视图显示已打开文件树；点大纲切换后显示目录树（目录说明…/三条链路/动手前必读），页面无 `.document-outline` 常驻面板 |
| 文件关联实测 | ✅ `HKCR\MarkText.Markdown\DefaultIcon` = `...\typorea-markdown.ico,0`，打开命令指向 `Typorea.exe` |


---

## 9. 侧边栏收起/展开按钮 · 编辑区加宽（2026-12-16 第三次迭代）

### 9.1 侧边栏收起 / 展开按钮
- **侧栏头部**（`sideBar/index.vue`）：搜索按钮右侧新增 `DArrowLeft` 收起按钮（28×28，tooltip / aria-label「收起侧栏」），
  点击调用 `SET_LAYOUT({ showSideBar:false })` 并同步菜单勾选状态。
- **标题栏左上角**（`titleBar/index.vue`）新增常驻切换按钮：原生标题栏模式使用 `.native-sidebar-toggle`
  （绝对定位 left 8px / top 2px），自定义标题栏模式放在 `.left-toolbar` 菜单按钮后；
  侧栏展开显示 `DArrowLeft`（收起侧栏），收起显示 `DArrowRight`（展开侧栏），`aria-pressed` 同步状态。
- 新增 i18n 键 `sideBar.actions.collapseSidebar` / `sideBar.actions.expandSidebar`（中英 + 其余 12 语言英文回退），
  `pnpm minify-locales` 校验通过。
- 实测：收起后 `.side-bar` 宽度 280 → 0，标题栏按钮 aria-label 切换为「展开侧栏」；再次点击恢复 280px。

### 9.2 编辑区宽度放大
- 默认 `--editorAreaWidth` 从 `820px` 改为 `min(1160px, 100%)`（`assets/styles/index.css` 与 `dark.theme.css`），
  内容列在宽屏上最多 1160px、窄屏时占满可用宽度并自动扣除侧栏宽度；正文可用宽度 696px → 1036px（+49%）。
- 用户自定义「编辑器行宽」偏好仍通过 `setEditorWidth` 覆盖默认值。
- 实测（1536×900 视口，侧栏展开）：`.mu-container` 宽 1160px，左距 324px、右距 52px；
  收起侧栏后内容列居中（左右各 188px 级别），不再出现原先 820px 列两侧大片空白。


---

## 10. 主题切换不再“打回原形”（2026-12-16 第四次迭代）

### 10.1 根因
切到 `aurora-night` 后看起来像旧版 MarkText，原因有三：
1. `aurora-night`（以及 `midnight-neon`/`sakura-light`）是早期按旧设计做的配色，emphasis 色是绿色 `#34d399/#2dd4bf`、深青底 `#0e1a1a`。
2. **全部内置主题文件**（35 个 `.theme.css`）在 `:root` 变量块后还带着旧版 MarkText 的结构性覆盖：
   - `--editorAreaWidth: 750px`（3 个新主题 860px）——一切主题就把加宽后的 1160px 编辑区缩回旧宽度；
   - `pre.mu-code-block { border: none !important; }`——把新设计的 12px 圆角卡片边框抹掉；
   - `.side-bar { border-right: ... !important }`、`.editor-tabs`、`figure...preview { box-shadow: ... !important }`、虚线分割线等旧装饰。
3. 主题切换由 `addThemeStyle` 动态注入 `<style id="ag-theme">`，其后加载的 `!important` 规则会覆盖 `typorea.css`。

### 10.2 修复
- **主题文件只保留配色 token**：脚本清理 35 个 `.theme.css`，删除 `:root` 之后的全部遗留结构规则；
  并删除所有主题中的 `--editorAreaWidth` 覆盖，统一回落到根默认 `min(1160px, 100%)`（自定义「编辑器行宽」仍可覆盖）。
- **重做 `aurora-night`**：改为紫靛极光体系——强调 `#a78bfa`、底 `#0c1020`、侧栏 `#080c18`、代码块 `#151a30/#e9e6ff`、
  标题近白 `#f1eeff`（不再绿色/彩虹标题）、边框 `rgba(234,230,255,.13)`；仅保留配色变量，无额外覆盖规则。
- `common/theme.ts` 启动底色与 `typorea-themes.spec.ts` 期望同步为 `#0c1020`。

### 10.3 验证
| 主题 | 宽度 | 代码块背景 | 边框/圆角 | 强调色 |
|---|---|---|---|---|
| aurora-night | 1160px | rgb(21,26,48) | 1px solid / 12px | #a78bfa |
| dracula | 1160px | rgb(68,71,90) | 1px solid / 12px | #bd93f9 |
| nord | 1160px | rgb(59,66,82) | 1px solid / 12px | #81a1c1 |
| light | 1160px | rgb(242,245,252) | 1px solid / 12px | #5b6cff |

- 单测：`typorea-themes`、`empty-state-button-contrast`、`icon-button-a11y`、`editor-theme-style` 共 4 文件 / 29 用例全部通过。
- 真实文档实测（1536×900，部署版）：aurora-night 下 H2 近白、引用竖条/链接为紫色、代码块保持圆角卡片；
  `dracula / nord / light / aurora-night` 切换宽度全部 1160px。
- 已更新部署 `D://software//ty//Typora`。

---

## 11. 分发给他人安装（Windows 安装包，2026-12-26）

### 11.1 构建
- 先 `pnpm minify-locales` 生成 14 个 `static/locales/*.min.json`，再 `electron-vite build` 产出 `out/`；
  已安装 Electron 45.0.0 缓存，打包时用镜像环境变量：
  `ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries/`、
  `ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/`、`CSC_IDENTITY_AUTO_DISCOVERY=false`，
  在 `packages/desktop` 下执行 `electron-builder --win --x64 --publish never`（`npmRebuild:false`，跳过 electron-rebuild）。
- 产物（`Typorea/dist/`）：
  - `typorea-win-x64-0.25.0-dev-setup.exe`（约 150 MB，NSIS 安装包，**发给别人的就是它**）
  - `typorea-win-x64-0.25.0-dev.zip`（约 188 MB，免安装 zip，解压即用）
- 安装包内已包含：`resources/app.asar`（当前 `out/` 全部代码）、`resources/app.asar.unpacked/node_modules/@vscode/ripgrep-win32-x64/bin/rg.exe`、
  `resources/static/locales/*.min.json`（14 个）、`resources/icons/{icon.ico,md.ico}`。

### 11.2 安装脚本修复（`build/windows/installer.nsh`）
- 品牌化后 exe 是 `typorea.exe`、打包应用名是 `typorea`（userData = `%APPDATA%\typorea`），但安装脚本仍写旧名：
  - `MarkText.Document` / `Markdown` 的 `shell\open\command` 指向 `$INSTDIR\marktext.exe` → 改为 `$INSTDIR\typorea.exe`，否则别人安装后双击 `.md` 找不到程序；
  - 卸载时清理的用户设置目录 `$APPDATA\marktext` → 改为 `$APPDATA\typorea`；
  - ProgId `MarkText.Document` 保留（升级兼容），显示名改为 “Typorea Markdown Document”。

### 11.3 验证（真实安装包）
- 解包版 `dist/win-unpacked/typorea.exe`：CDP 启动 `temp/smoke.md`，标题 `smoke.md - Typorea`、编辑区/侧栏/主题注入齐全、宽度 1160px、标题/代码块/引用/表格渲染正常。
- 静默安装 `/S /D=%TEMP%\ty-install-test`（20s，exit 0）：文件、桌面/开始菜单快捷方式、卸载器 `Uninstall typorea.exe` 均生成；
  注册表 `HKCU\Software\Classes\MarkText.Document\shell\open\command` 与 `Markdown\shell\open\command` 均指向 `<安装目录>\typorea.exe "%1"`，图标指向 `<安装目录>\resources\icons\md.ico,0`。
- 安装后的 exe 同样通过 CDP 冒烟（1160px、DOM 完整）。
- 静默卸载 `/S`（4s）：安装目录、快捷方式、ProgId、卸载项全部清除；`.md/.markdown` 等关联恢复原状（测试前已备份 HKCU 相关值并在测试后核对还原）。
- 未做代码签名（无证书）：他人首次运行会弹 SmartScreen，需点「更多信息 → 仍要运行」。

### 11.4 GitHub Release（v0.25.0-dev）
- 发布页：https://github.com/123caiji/typorea/releases/tag/v0.25.0-dev （非 draft、非 prerelease，`releases/latest` 正确跳转），tag 指向 main `1d502248`。
- 资产：`typorea-win-x64-0.25.0-dev-setup.exe`（156,846,365 B）、`typorea-win-x64-0.25.0-dev.zip`（197,207,542 B）、`SHA256SUMS.txt`（200 B）；
  GitHub API 记录的 asset `digest` 与本地 `sha256sum` 完全一致（setup `b61a370e…`、zip `5add9fb0…`）。
- 上传方式：`curl --noproxy '*'` 直连 `uploads.github.com`（实测 1.0–1.3 MB/s；走 127.0.0.1 代理 CONNECT 不通）；
  先 `gh release create --draft` 建草稿 → 逐个 POST 资产 → 用 `gh api -X PATCH … -F draft=false` 发布。
- README「Download and Installation」由上游 macOS/Chocolatey/Winget 文案改为真实 Windows 包说明（main `1d502248`）。
- 公开下载验证：`.../releases/latest` 302 → `tag/v0.25.0-dev`；公开资产链接 Content-Length = 156,846,365；`SHA256SUMS.txt` 公开可取回。
