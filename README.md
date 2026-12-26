<p align="center"><img src="docs/assets/logo-small.png" alt="Typorea" width="100" height="100"></p>

<h1 align="center">Typorea</h1>

<div align="center">
  <a href="https://twitter.com/intent/tweet?via=123caiji&url=https://github.com/123caiji/typorea/&text=What%20do%20you%20want%20to%20say%20to%20app?&hashtags=Typorea">
    <img src="https://img.shields.io/twitter/url/https/github.com/123caiji/typorea.svg?style=for-the-badge" alt="twitter">
  </a>
</div>
<div align="center">
  <strong>:high_brightness: Next generation markdown editor :crescent_moon:</strong><br>
  A simple and elegant open-source markdown editor that focused on speed and usability.<br>
  <sub>Available for Linux, macOS and Windows.</sub>
</div>

<div align="center">
  <sub><b>Typorea</b> — a personal fork of MarkText, developed by <a href="https://github.com/123caiji">123caiji</a>. Built on the MIT-licensed MarkText codebase with original attribution preserved.</sub>
</div>

<div align="center">
  <!-- License -->
  <a href="LICENSE">
    <img src="https://img.shields.io/github/license/123caiji/typorea.svg" alt="LICENSE">
  </a>
</div>

<div align="center">
  <h3>
    <a href="https://123caiji.github.io/typorea">
      Website
    </a>
    <span> | </span>
    <a href="https://github.com/123caiji/typorea#features">
      Features
    </a>
    <span> | </span>
    <a href="https://github.com/123caiji/typorea#download-and-installation">
      Downloads
    </a>
    <span> | </span>
    <a href="https://github.com/123caiji/typorea#development">
      Development
    </a>
    <span> | </span>
    <a href="https://github.com/123caiji/typorea#contribution">
      Contribution
    </a>
  </h3>
</div>

<div align="center">
  <sub>Translations:</sub>
  <a href="docs/i18n/README-zh_cn.md#readme">
    <span>:cn:</span>
  </a>
  <a href="docs/i18n/README-zh_tw.md#readme">
    <span>:taiwan:</span>
  </a>
  <a href="docs/i18n/README-jp.md#readme">
    <span>:jp:</span>
  </a>
  <a href="docs/i18n/README-fr.md#readme">
    <span>:fr:</span>
  </a>
  <a href="docs/i18n/README-tr.md#readme">
    <span>:tr:</span>
  </a>
  <a href="docs/i18n/README-es.md#readme">
    <span>:es:</span>
  </a>
  <a href="docs/i18n/README-pt.md#readme">
    <span>:portugal:</span>
  </a>
  <a href="docs/i18n/README-kr.md#readme">
    <span>:kr:</span>
  </a>
  <a href="docs/i18n/README-bn.md#readme">
    <span>:bangladesh:</span>
  </a>
</div>

<div align="center">
  <sub>This Markdown editor that could. Built with ❤︎ by
    <a href="https://github.com/Jocs">Jocs</a> and
    <a href="https://github.com/123caiji/typorea/graphs/contributors">
      contributors
    </a>
    .
  </sub>
</div>

<br />

<h2 align="center">Sponsors</h2>

MarkText is an open-source Markdown editor powered by the support of its community. If MarkText improves your workflow, please consider [sponsoring the project](https://github.com/sponsors/marktext). Thank you to all the sponsors ❤️

**Special Sponsor**

<table>
<tr>
<td width="182"><a href="https://serpapi.com/?utm_source=marktext"><img src="docs/assets/sponsors/serpapi.png" width="150"></a></td>
<td align="left"><a href="https://serpapi.com/?utm_source=marktext">Scrape Google and other search engines from our fast, easy, and complete API.</a></td>
</tr>
</table>

<!-- current-sponsors:start -->

**Current Public Sponsors (2)**

[![Current public sponsors](docs/assets/sponsors/current.svg)](https://github.com/sponsors/marktext)

Only active, public GitHub sponsors are listed here. Thank you to our private sponsors as well.

<!-- current-sponsors:end -->

## Screenshot

![](docs/assets/marktext.png?raw=true)

## Features

- Realtime preview (WYSIWYG) and a clean and simple interface to get a distraction-free writing experience.
- Support [CommonMark Spec](https://spec.commonmark.org), [GitHub Flavored Markdown Spec](https://github.github.com/gfm/) and selective support [Pandoc markdown](https://pandoc.org/MANUAL.html#pandocs-markdown).
- Markdown extensions such as math expressions (KaTeX), front matter and emojis.
- Support paragraphs and inline style shortcuts to improve your writing efficiency.
- Output **HTML** and **PDF** files.
- Various [themes](https://123caiji.github.io/typorea/docs/themes): **Cadmium Light**, **Material Dark** etc.
- Various editing modes: **Source Code mode**, **Typewriter mode**, **Focus mode**.
- Paste images directly from clipboard.
- **Typorea additions**: **Copy as Markdown** (menu / editor & reading context menus), local `assets/` relative image workflow with an **Organize Image Assets** command (copy/rename/rewrite links, report missing/unused files), **Zen Mode** (hide sidebar + tab bar + focus mode), three extra built-in themes (**Midnight Neon**, **Aurora Night**, **Sakura Light**), and a **custom background wallpaper** (path/URL, opacity, blur, dim overlay) that layers on top of any theme. See [docs/TYPOREA_UPGRADE.md](docs/TYPOREA_UPGRADE.md).

## Download and Installation

Prebuilt packages are published on the [Releases page](https://github.com/123caiji/typorea/releases/latest).

| Platform | Package | Notes |
| --- | --- | --- |
| Windows 10 / 11 x64 | `typorea-win-x64-<version>-setup.exe` | Installer (recommended): creates desktop / Start Menu shortcuts and associates `.md` / `.markdown` files with Typorea |
| Windows 10 / 11 x64 | `typorea-win-x64-<version>.zip` | Portable: extract and run `typorea.exe` |

#### Windows

1. Download `typorea-win-x64-<version>-setup.exe` from the [release page](https://github.com/123caiji/typorea/releases/latest) and run it.
2. The build is not code-signed yet. If Windows SmartScreen shows “Windows protected your PC”, click **More info → Run anyway**.
3. Follow the setup wizard (you can choose the installation directory). Desktop / Start Menu shortcuts and Markdown file associations are created automatically.
4. Prefer a portable copy? Download the `.zip`, extract it anywhere and run `typorea.exe`.

#### macOS / Linux

Prebuilt macOS and Linux packages are not published in this fork yet; build from source (see [Development](#development)).

## Development

If you wish to build MarkText yourself, please check out our [build instructions](https://123caiji.github.io/typorea/docs/dev/build).

- [User documentation](https://123caiji.github.io/typorea/docs/introduction)
- [Developer documentation](https://123caiji.github.io/typorea/docs/dev/overview)

If you have any questions regarding MarkText, you are welcome to write an issue. When doing so please use the default format found when opening an issue. Of course, if you submit a PR directly, it will be greatly appreciated.

## Contribution

MarkText is in development, please make sure to read the [Contributing Guide](.github/CONTRIBUTING.md) before making a pull request. Want to add some features to MarkText? Refer to our [roadmap](https://github.com/123caiji/typorea/projects) and open issues.

## Contributors

> **Upstream**: MarkText is created by Jocs and the MarkText Contributors (see [LICENSE](LICENSE)). Typorea is a fork maintained by [123caiji](https://github.com/123caiji).

Thank you to all the people who have already contributed to MarkText[[contributors](https://github.com/123caiji/typorea/graphs/contributors)].

<a href="https://github.com/123caiji/typorea/graphs/contributors"><img src="https://opencollective.com/marktext/contributors.svg?width=890" /></a>

## License

[**MIT**](LICENSE).
