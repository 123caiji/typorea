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
