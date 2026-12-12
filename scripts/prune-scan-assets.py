#!/usr/bin/env python3
"""Prune unreferenced hashed assets in a mirrored scan/ directory.

Scans every live HTML/JS/CSS/manifest file under <scan_dir> (excluding assets/)
to collect referenced assets, follows transitive dynamic imports and CSS/asset
references inside kept files in <scan_dir>/assets/, and deletes ONLY orphaned
files that nothing references. Preserves assets needed by concurrently published
scan HTML routes that may still point at a previous build's hashes.
"""

from __future__ import annotations

import os
import re
import sys

TEXT_EXTS = {
    ".html",
    ".htm",
    ".js",
    ".mjs",
    ".cjs",
    ".css",
    ".json",
    ".webmanifest",
    ".xml",
    ".txt",
    ".svg",
}
TRANSITIVE_EXTS = {".js", ".mjs", ".css", ".json", ".svg", ".html", ".map"}

PAT_ASSETS = re.compile(r"(?:/scan/|\.\.?/|/)?assets/([A-Za-z0-9._/\-]+)")
PAT_TOKEN = re.compile(
    r'["\'(](?:\./|/scan/assets/|assets/|/)?([A-Za-z0-9._\-]+\.(?:js|mjs|css|woff2?|ttf|eot|otf|svg|png|jpe?g|webp|gif|ico|avif|mp4|webm|wasm|json|map))(?:\?[^"\')]*)?["\')]'
)


def main() -> int:
    if len(sys.argv) != 2:
        print(f"Usage: {sys.argv[0]} <scan_dir>", file=sys.stderr)
        return 2

    scan_dir = os.path.abspath(sys.argv[1])
    assets_dir = os.path.join(scan_dir, "assets")
    if not os.path.isdir(assets_dir):
        print(f"No assets dir at {assets_dir}; nothing to prune.")
        return 0

    all_assets: set[str] = set()
    sizes: dict[str, int] = {}
    for dp, _, fns in os.walk(assets_dir):
        for fn in fns:
            full = os.path.join(dp, fn)
            rel = os.path.relpath(full, assets_dir).replace(os.sep, "/")
            all_assets.add(rel)
            sizes[rel] = os.path.getsize(full)

    if not all_assets:
        print("assets/ is empty; nothing to prune.")
        return 0

    kept: set[str] = set()
    for dp, _, fns in os.walk(scan_dir):
        if os.path.commonpath([dp, assets_dir]) == assets_dir:
            continue
        for fn in fns:
            if os.path.splitext(fn)[1].lower() not in TEXT_EXTS:
                continue
            fp = os.path.join(dp, fn)
            try:
                content = open(fp, "r", encoding="utf-8", errors="ignore").read()
            except OSError:
                continue
            for m in PAT_ASSETS.finditer(content):
                cand = m.group(1).rstrip('.,;:)"\'')
                if cand in all_assets:
                    kept.add(cand)

    if not kept:
        print(
            f"Safety abort: 0 referenced assets found in {scan_dir} across {len(all_assets)} files in assets/.",
            file=sys.stderr,
        )
        return 1

    queue = list(kept)
    visited: set[str] = set()
    while queue:
        rel = queue.pop()
        if rel in visited:
            continue
        visited.add(rel)
        if os.path.splitext(rel)[1].lower() not in TRANSITIVE_EXTS:
            continue
        fp = os.path.join(assets_dir, rel)
        try:
            content = open(fp, "r", encoding="utf-8", errors="ignore").read()
        except OSError:
            continue
        for pat in (PAT_ASSETS, PAT_TOKEN):
            for m in pat.finditer(content):
                cand = m.group(1).rstrip('.,;:)"\'')
                if cand in all_assets and cand not in kept:
                    kept.add(cand)
                    queue.append(cand)

    orphans = sorted(all_assets - kept)
    for rel in orphans:
        os.remove(os.path.join(assets_dir, rel))

    before_bytes = sum(sizes.values())
    after_bytes = sum(sizes[r] for r in kept)
    print(
        f"Pruned {len(orphans)} orphaned assets in {assets_dir}: "
        f"{len(all_assets)} -> {len(kept)} files "
        f"({before_bytes / (1024 * 1024):.2f} MiB -> {after_bytes / (1024 * 1024):.2f} MiB)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
