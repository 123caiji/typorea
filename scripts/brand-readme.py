#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Typorea README 品牌化：替换品牌名、修正徽章、加入 fork 说明与开发者署名。"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
p = ROOT / "README.md"
s = p.read_text(encoding="utf-8")

# 1) 品牌名 → Typorea（正文与标题）
s = s.replace("<h1 align=\"center\">MarkText</h1>", "<h1 align=\"center\">Typorea</h1>")
s = s.replace('alt="MarkText"', 'alt="Typorea"')
s = s.replace("happyMarkText", "Typorea")

# 2) 徽章：移除会显示 0 的下载量徽章（新仓库无数据），保留 license 徽章并指向本仓库
import re
s = re.sub(
    r"  <!-- Downloads total -->.*?alt=\"latest download\"\s*>\s*\n\s*</a>\n",
    "",
    s,
    flags=re.S,
)
s = s.replace(
    "https://img.shields.io/github/license/marktext/marktext.svg",
    "https://img.shields.io/github/license/123caiji/typorea.svg",
)
# sponsors 徽章指向上游，新项目无赞助 → 移除整块
s = re.sub(r"  <!-- sponsors -->\n.*?alt=\"sponsors\"\s*>\s*\n", "", s, flags=re.S)

# 3) twitter via 账号
s = s.replace("via=marktextme", "via=123caiji")

# 4) 在开头门面后插入 fork 说明（在 <br> 之后、License 徽章区之前）
fork_note = """
<div align="center">
  <sub><b>Typorea</b> — a personal fork of MarkText, developed by <a href="https://github.com/123caiji">123caiji</a>. Built on the MIT-licensed MarkText codebase with original attribution preserved.</sub>
</div>
"""
if "a personal fork of MarkText" not in s:
    s = s.replace("\n<br>\n\n<div align=\"center\">\n  <!-- License -->", fork_note + "\n<div align=\"center\">\n  <!-- License -->", 1)

# 5) Contributors 段：保留上游署名说明（合规），追加 fork 维护者
if "## Contributors" in s and "123caiji" in s:
    marker = "## Contributors\n"
    addition = (
        "\n> **Upstream**: MarkText is created by Jocs and the MarkText Contributors (see [LICENSE](LICENSE)). "
        "Typorea is a fork maintained by [123caiji](https://github.com/123caiji).\n"
    )
    if "Upstream**: MarkText" not in s:
        idx = s.find(marker)
        if idx != -1:
            end = idx + len(marker)
            s = s[:end] + addition + s[end:]

p.write_text(s, encoding="utf-8")
print("README 品牌化完成")
print("剩余 MarkText 文本（应为上游署名相关）:")
for i, line in enumerate(s.splitlines(), 1):
    if "MarkText" in line:
        print(f"  L{i}: {line.strip()[:110]}")
