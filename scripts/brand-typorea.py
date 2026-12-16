#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Typorea 品牌化脚本：把 MarkText 官方外链/元数据替换为 Typorea（用户账号）自有。

用法：python scripts/brand-typorea.py
特性：
  - 幂等：重复运行不会重复替换（新串不含旧串）
  - 精确：只替换指向 marktext 主项目/官网的链接；保留 muya 等独立上游仓库
  - 可审计：输出每个文件的改动次数，并生成 BRANDING_LOG.md
  - 合规：不触碰 LICENSE 与其中的版权署名（MIT 要求保留）
"""
import os
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
USER = "123caiji"
REPO = "typorea"
REPO_URL = f"https://github.com/{USER}/{REPO}"
PAGES_URL = f"https://{USER}.github.io/{REPO}"

# 精确替换规则：顺序敏感（先长后短）
RULES = [
    # 主项目 GitHub 链接（含子路径、.git、#anchor、issues 等）
    (re.compile(r"https://github\.com/marktext/marktext"), REPO_URL),
    # shields.io 徽章内嵌的裸域名（无 https:// 前缀）
    (re.compile(r"github\.com/marktext/marktext"), f"github.com/{USER}/{REPO}"),
    # 官网/文档站 → 用户的 GitHub Pages（需建仓启用 Pages 后生效）
    (re.compile(r"https://marktext\.me"), PAGES_URL),
    # website 子包 wrangler 配置里的裸域名（www 先替换，避免被短域名规则拆开）
    (re.compile(r"www\.marktext\.me"), f"www.{USER}.github.io"),
    (re.compile(r"marktext\.me"), f"{USER}.github.io"),
    # 包名/项目名（限定在配置与文案上下文，避免误伤依赖）
    (re.compile(r'(?<=["\'])marktext(?=["\'])'), "typorea"),
]

# 跳过二进制与不需要改的目录
SKIP_DIRS = {".git", "node_modules", "out", "dist", ".pnpm-store"}
SKIP_EXT = {
    ".png", ".jpg", ".jpeg", ".gif", ".ico", ".icns", ".svg",
    ".woff", ".woff2", ".ttf", ".eot", ".lock", ".min.js", ".map",
}
# 这些文件保留原样（版权/上游归属）
SKIP_FILES = {"LICENSE", "pnpm-lock.yaml"}


def should_process(path: Path) -> bool:
    if path.name in SKIP_FILES:
        return False
    if path.suffix.lower() in SKIP_EXT:
        return False
    if any(part in SKIP_DIRS for part in path.parts):
        return False
    try:
        path.read_text(encoding="utf-8")
        return True
    except (UnicodeDecodeError, OSError):
        return False


def apply_rules(text: str):
    changes = {}
    out = text
    for pattern, repl in RULES:
        out, n = pattern.subn(repl, out)
        if n:
            changes[pattern.pattern] = n
    return out, changes


def main():
    log_lines = [
        "# Typorea 品牌化改动日志",
        "",
        f"- 目标仓库：`{REPO_URL}`",
        f"- 文档站：`{PAGES_URL}`",
        f"- 全局 Git 账号：`{USER}`",
        "",
        "| 文件 | 改动次数 | 规则 |",
        "|------|---------:|------|",
    ]
    total_files = 0
    total_changes = 0
    for path in sorted(ROOT.rglob("*")):
        if not path.is_file() or not should_process(path):
            continue
        try:
            text = path.read_text(encoding="utf-8")
        except (UnicodeDecodeError, OSError):
            continue
        new_text, changes = apply_rules(text)
        if changes:
            path.write_text(new_text, encoding="utf-8")
            rel = path.relative_to(ROOT).as_posix()
            n = sum(changes.values())
            total_files += 1
            total_changes += n
            rules_str = "; ".join(f"{k}×{v}" for k, v in changes.items())
            log_lines.append(f"| `{rel}` | {n} | {rules_str} |")

    log_lines += [
        "",
        f"**合计：{total_files} 个文件，{total_changes} 处改动。**",
        "",
        "## 保留未改（合规要求）",
        "",
        "- `LICENSE`：MIT 原文与版权署名（Copyright (c) 2017-present Luo Ran / MarkText Contributors）必须保留。",
        "- `github.com/marktext/muya`：独立上游仓库链接，保留以避免指向不存在的仓库。",
        "- 第三方依赖与工具链接：与 Typorea 无关，保留。",
        "",
        "## 需你后续确认",
        "",
        f"- GitHub Pages 文档站 `{PAGES_URL}` 需在仓库设置中启用 Pages 后才可访问；",
        "  若你希望指向别处，修改本脚本的 `PAGES_URL` 后重跑即可。",
    ]
    (ROOT / "BRANDING_LOG.md").write_text("\n".join(log_lines), encoding="utf-8")
    print(f"品牌化完成：{total_files} 文件 / {total_changes} 处改动")
    print("详细日志：BRANDING_LOG.md")


if __name__ == "__main__":
    main()
