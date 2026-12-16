#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Typorea 应用身份品牌化：处理结构化字段与源码中的应用名常量。
与 brand-typorea.py 的分工：后者替换外链/文案，本脚本处理 appId/productName/author/应用名常量。
幂等、可审计。合规：不改 LICENSE 与版权署名。
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
USER = "123caiji"
REPO = "typorea"
REPO_URL = f"https://github.com/{USER}/{REPO}"
AUTHOR = {"name": USER, "email": "2643140771@qq.com", "url": f"https://github.com/{USER}"}

changes_log = []


def log(path, field, old, new):
    changes_log.append(f"| `{path}` | {field} | `{old}` | `{new}` |")
    print(f"  {path}: {field} -> {new}")


def edit_json(path, transforms):
    p = ROOT / path
    d = json.loads(p.read_text(encoding="utf-8"))
    for key, val in transforms.items():
        old = d.get(key)
        if old != val:
            d[key] = val
            log(path, key, str(old)[:60], str(val)[:60])
    p.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def edit_text(path, rules):
    p = ROOT / path
    s = p.read_text(encoding="utf-8")
    orig = s
    for pattern, repl, label in rules:
        s2, n = re.subn(pattern, repl, s)
        if n:
            log(path, label, f"{n} 处", repl)
            s = s2
    if s != orig:
        p.write_text(s, encoding="utf-8")


def main():
    print("=== 1. 根包 package.json ===")
    edit_json("package.json", {
        "name": "typorea-monorepo",
        "description": "Typorea monorepo root",
    })

    print("=== 2. desktop 包 package.json ===")
    dp = ROOT / "packages/desktop/package.json"
    d = json.loads(dp.read_text(encoding="utf-8"))
    for key, val in {
        "description": "Typorea - a next-generation Markdown editor",
        "author": AUTHOR,
        "homepage": REPO_URL,
        "repository": {"type": "git", "url": f"git+{REPO_URL}.git"},
        "bugs": {"url": f"{REPO_URL}/issues"},
    }.items():
        old = d.get(key)
        if old != val:
            d[key] = val
            log("packages/desktop/package.json", key, str(old)[:60], str(val)[:60])
    dp.write_text(json.dumps(d, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print("=== 3. electron-builder.yml ===")
    edit_text("packages/desktop/electron-builder.yml", [
        (r"appId:\s*com\.github\.marktext\.marktext", f"appId: com.github.{USER}.{REPO}", "appId"),
        (r"productName:\s*MarkText", f"productName: Typorea", "productName"),
        (r"executableName:\s*marktext", "executableName: typorea", "executableName(win)"),
        (r"artifactName:\s*'marktext-", "artifactName: 'typorea-", "artifactName"),
    ])

    print("=== 4. 应用名常量（源码） ===")
    edit_text("packages/desktop/src/renderer/src/components/about/index.vue", [
        (r"const name = 'MarkText'", "const name = 'Typorea'", "about 名称"),
    ])
    edit_text("packages/desktop/src/renderer/src/components/titleBar/windowTitle.ts", [
        (r"const APP_NAME = 'MarkText'", "const APP_NAME = 'Typorea'", "窗口标题名"),
    ])
    edit_text("packages/desktop/src/main/index.ts", [
        (r"productName:\s*'MarkText'", "productName: 'Typorea'", "productName"),
    ])
    edit_text("packages/desktop/src/main/exceptionHandler.ts", [
        (r"companyName:\s*'MarkText'", f"companyName: '{USER}'", "companyName"),
        (r"productName:\s*'MarkText'", "productName: 'Typorea'", "productName"),
    ])
    edit_text("packages/desktop/src/main/cli/index.ts", [
        (r"writeLine\(`MarkText: \$\{MARKTEXT_VERSION_STRING\}`\)",
         "writeLine(`Typorea: ${MARKTEXT_VERSION_STRING}`)", "CLI 版本前缀"),
    ])

    print("=== 5. 版本常量重命名（MARKTEXT_ -> TYPOREA_）===")
    # 全局把 MARKTEXT_VERSION / MARKTEXT_VERSION_STRING 常量改名为 TYPOREA_*
    files = []
    for p in (ROOT / "packages/desktop").rglob("*"):
        if p.is_file() and p.suffix in {".ts", ".js", ".vue", ".d.ts"}:
            if "node_modules" in p.parts:
                continue
            try:
                s = p.read_text(encoding="utf-8")
            except (UnicodeDecodeError, OSError):
                continue
            if "MARKTEXT_VERSION" in s:
                s2 = s.replace("MARKTEXT_VERSION", "TYPOREA_VERSION")
                p.write_text(s2, encoding="utf-8")
                files.append(p.relative_to(ROOT).as_posix())
    if files:
        log("桌面源码", "MARKTEXT_VERSION→TYPOREA_VERSION", f"{len(files)} 文件", "完成")

    # electron.vite.config.ts 的 define 键也要改
    edit_text("packages/desktop/electron.vite.config.ts", [
        (r"MARKTEXT_VERSION_STRING: JSON\.stringify", "TYPOREA_VERSION_STRING: JSON.stringify", "define key 1"),
        (r"MARKTEXT_VERSION: JSON\.stringify", "TYPOREA_VERSION: JSON.stringify", "define key 2"),
    ])

    # 写日志
    lines = [
        "# Typorea 应用身份品牌化日志", "",
        f"- 作者：`{USER}` ({AUTHOR['email']})", f"- 仓库：`{REPO_URL}`", "",
        "| 文件 | 字段 | 原值 | 新值 |", "|------|------|------|------|",
        *changes_log, "",
        "## 合规保留", "",
        "- `LICENSE` 未改：MIT 原文与 `Copyright (c) 2017-present Luo Ran / MarkText Contributors` 署名完整保留。",
        "- 源码文件头的版权注释（如有）未删除。",
        "- `github.com/marktext/muya` 独立上游仓库链接保留。",
    ]
    (ROOT / "IDENTITY_LOG.md").write_text("\n".join(lines), encoding="utf-8")
    print(f"\n完成：{len(changes_log)} 处改动，详见 IDENTITY_LOG.md")


if __name__ == "__main__":
    main()
