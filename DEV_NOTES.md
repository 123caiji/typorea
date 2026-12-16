# Typorea 开发笔记

> 本人 fork 的 Markdown 编辑器项目，基于 MarkText（MIT）二次开发。
> 项目主页：https://github.com/123caiji/typorea

---

## 一、项目身份

| 项 | 值 |
|----|-----|
| 项目名 | Typorea |
| 上游 | MarkText（MIT License，作者 Jocs / MarkText Contributors） |
| 维护者 | 123caiji |
| 版本基线 | v0.25.0-dev（develop 分支，commit `285d14d`） |
| 定位 | 对标 Typora 视觉与功能的开源 Markdown 编辑器 |

合规说明：
- `LICENSE` 保留 MIT 原文与上游版权署名（法律要求）。
- 所有品牌化改动集中在两个脚本中，可审计、可回滚：`scripts/brand-typorea.py`（外链/文案）、`scripts/brand-identity.py`（应用身份）。
- 上游 `github.com/marktext/muya` 作为独立依赖仓库，链接保留不改。

## 二、已完成的品牌化（外链 → 本人账号）

- 官方外链：`github.com/marktext/marktext` → `github.com/123caiji/typorea`（246+ 处）
- 文档站：`marktext.me` → `123caiji.github.io/typorea`（需启用 Pages）
- 应用身份：`appId`、`productName`、`executableName`、窗口标题、关于页、CLI 版本前缀均为 Typorea
- 元数据：`author`/`homepage`/`repository`/`bugs` 指向本人账号
- 品牌化脚本幂等，重复运行零改动（已验证）

详见 `BRANDING_LOG.md` 与 `IDENTITY_LOG.md`。

## 三、第一个移植功能：Alert 提示块配色对齐 Typora

**背景**：规格手册（`../MarkText-Typora/Typora功能与样式规格参考手册.md`）从 Typora 备份提取了 Alert 五色调规格。

**发现**：MarkText v0.25 已内置 GitHub Alert 功能（`packages/muya/src/block/githubAlerts.ts`），配色在 `packages/muya/src/assets/styles/githubAlerts.css`，但有两处与 Typora 规格不同。

**改动**（源码级定制，非 CSS 覆盖）：

| 类型 | 上游值 | Typorea 值（Typora 规格） | 文件位置 |
|------|--------|--------------------------|----------|
| tip | `#1a7f37` | `#1f883d` | `packages/muya/src/assets/styles/githubAlerts.css` |
| caution | `#d1242f` | `#cf222e` | 同上 |

note/important/warning 三色原本就与 Typora 一致（`#0969da`/`#8250df`/`#9a6700`），无需改动。

**为何选这个作为第一个功能**：
- 改动小、可验证、有明确对标依据（Typora 默认主题的 alert 配色）。
- 展示"读规格 → 定位源码 → 精确定制 → 注释来源"的完整开发流程。
- Alert 是高频写作元素，视觉辨识度高。

## 四、如何扩展（下一个功能建议）

按规格手册第五章的优先级：

1. **Copy-as 多格式**：在 muya 的 `clipboard/` 模块扩展"复制为 HTML/Markdown/Tex"命令。
2. **可插拔搜索服务**：参照 Typora `conf.default.json` 的 `[caption, url模板]` 设计，在 preferences 中加搜索服务配置。
3. **四类字体族配置**：把单一字体字段重构为 standard/serif/sansSerif/monospace 四类（Typora 的设计）。
4. **大纲折叠状态持久化**：增强 outline 模块的交互细节。

每个功能建议：先写规格（对照手册）→ 定位源码 → 小步改动 → 加注释说明来源 → typecheck 验证 → git commit。

## 五、构建状态与已知限制

- 依赖安装：使用 `pnpm install --ignore-scripts`（因 `native-keymap`/`ced` 原生模块需要 VS C++ Build Tools，本机未装）。
  - 影响：原生快捷键映射、编码自动检测功能不可用；前端 dev/typecheck 不受影响。
  - 解决：安装 Visual Studio 2022 Build Tools（勾选"使用 C++ 的桌面开发"）后执行 `pnpm rebuild`。
- 构建验证：**已通过**。
  - `pnpm typecheck`：通过（0 错误）。
  - `pnpm build`：通过（`✓ built in 19.55s`，main/preload/renderer 三进程全部打包）。
  - 产物核验：Alert Typora 规格色（`#1f883d`/`#cf222e`）与 Typorea 品牌标识均出现在 `packages/desktop/out/` 中，确认定制真实生效。
- Git 状态：本地分支 `typorea-branding`，首个提交 `e37803f`（85 文件，869+/425-）。**未推送**（遵守只读账号约定）。

## 六、快速命令

```bash
# 安装依赖（跳过原生编译）
pnpm install --ignore-scripts

# 类型检查
pnpm typecheck

# 开发模式（需交互桌面）
pnpm dev

# 构建 Windows 版
pnpm build:win:x64

# 重新品牌化（改了账号后）
python scripts/brand-typorea.py
python scripts/brand-identity.py
python scripts/brand-readme.py
```
