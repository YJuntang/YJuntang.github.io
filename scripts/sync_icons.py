#!/usr/bin/env python3
"""Sync and optimize project icons from their upstream GitHub repositories."""

from __future__ import annotations

import datetime as dt
import hashlib
import io
import json
import os
import re
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
ASSETS_DIR = ROOT / "assets"
MANIFEST_PATH = ASSETS_DIR / ".icon-sources.json"
INDEX_PATH = ROOT / "index.html"
SITEMAP_PATH = ROOT / "sitemap.xml"

TARGET_SIZE = (168, 168)

PROJECTS: list[dict[str, Any]] = [
    {
        "id": "syntax2drawio",
        "repo": "YJuntang/Syntax2DrawIO",
        "kind": "svg",
        "candidates": [
            "src-tauri/icons/app-icon.svg",
            "public/favicon.svg",
        ],
        "output_svg": "assets/syntax2drawio-app-icon.svg",
        "html_refs": ["assets/syntax2drawio-app-icon.svg"],
    },
    {
        "id": "unlink",
        "repo": "YJuntang/UnLink",
        "kind": "raster",
        "candidates": [
            "app/src/main/res/drawable/ic_launcher.png",
            "app/src/main/res/mipmap-xxxhdpi/ic_launcher.png",
            "app_icon.png",
        ],
        "output_png": "assets/unlink-icon.png",
        "output_webp": "assets/unlink-icon.webp",
        "html_refs": ["assets/unlink-icon.webp", "assets/unlink-icon.png"],
    },
    {
        "id": "rentsplit",
        "repo": "YJuntang/RentSplit",
        "kind": "raster",
        "candidates": [
            "app_icon.png",
            "app/src/main/res/mipmap-xxxhdpi/ic_launcher.png",
        ],
        "output_png": "assets/rent-split-icon.png",
        "output_webp": "assets/rent-split-icon.webp",
        "html_refs": ["assets/rent-split-icon.webp", "assets/rent-split-icon.png"],
    },
]


def _github_headers(accept: str = "application/vnd.github+json") -> dict[str, str]:
    headers = {
        "User-Agent": "YJuntang-Portfolio-Icon-Sync/1.0",
        "Accept": accept,
    }
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def fetch_url(url: str, accept: str = "*/*") -> bytes:
    """Fetch bytes from a URL using standard GitHub headers."""
    req = urllib.request.Request(url, headers=_github_headers(accept=accept))
    with urllib.request.urlopen(req, timeout=20) as resp:
        return resp.read()


def get_default_branch(repo: str) -> str:
    """Resolve the repository's default branch via the GitHub API, falling back to 'main'."""
    try:
        data = json.loads(fetch_url(f"https://api.github.com/repos/{repo}").decode("utf-8"))
        branch = data.get("default_branch")
        if isinstance(branch, str) and branch:
            return branch
    except (urllib.error.URLError, json.JSONDecodeError, ValueError):
        pass
    return "main"


def fetch_upstream_icon(repo: str, branch: str, candidates: list[str]) -> tuple[str, bytes]:
    """Download the first matching candidate icon path from the upstream repo."""
    for rel_path in candidates:
        raw_url = f"https://raw.githubusercontent.com/{repo}/{branch}/{rel_path}"
        try:
            return rel_path, fetch_url(raw_url)
        except urllib.error.HTTPError as exc:
            if exc.code == 404:
                continue
            raise
    raise FileNotFoundError(f"No candidate icon found in {repo}@{branch}: {candidates}")


def _color_distance(a: tuple[int, int, int], b: tuple[int, int, int]) -> int:
    return abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2])


def detect_framed_inset(im: Image.Image) -> int | None:
    """Detect a symmetric outer frame ring (e.g. squircle mockups) and return crop inset in px."""
    w, h = im.size
    if w != h or w < 128:
        return None

    rgb = im.convert("RGB")
    cx, cy = w // 2, h // 2
    step = max(6, int(w * 0.015))
    min_d, max_d = int(w * 0.12), int(w * 0.22)

    # Confirm the outer 10% border around all 4 midlines is close to the corner tone (allowing soft gradients).
    corner = rgb.getpixel((max(2, int(w * 0.02)), max(2, int(h * 0.02))))
    for frac in (0.04, 0.09):
        d = int(w * frac)
        samples = [
            rgb.getpixel((d, cy)),
            rgb.getpixel((w - 1 - d, cy)),
            rgb.getpixel((cx, d)),
            rgb.getpixel((cx, h - 1 - d)),
        ]
        if any(_color_distance(s, corner) > 85 for s in samples):
            return None

    # Scan inward along all 4 midlines for a sharp, symmetric rim transition.
    transitions: list[int] = []
    probes = [
        lambda d: rgb.getpixel((d, cy)),
        lambda d: rgb.getpixel((w - 1 - d, cy)),
        lambda d: rgb.getpixel((cx, d)),
        lambda d: rgb.getpixel((cx, h - 1 - d)),
    ]
    for probe in probes:
        outer_ref = probe(min_d - step)
        hit = None
        for d in range(min_d, max_d):
            if _color_distance(probe(d), outer_ref) > 55:
                inner_ref = probe(min(d + step, w // 3))
                if _color_distance(inner_ref, outer_ref) > 28:
                    hit = d
                    break
        if hit is None:
            return None
        transitions.append(hit)

    if max(transitions) - min(transitions) > int(w * 0.02):
        return None

    return max(transitions) + max(4, int(w * 0.008))


def optimize_raster_icon(raw_bytes: bytes, out_png: Path, out_webp: Path) -> None:
    """Crop any baked-in outer frame, resize to 168x168, and write PNG + WebP."""
    im = Image.open(io.BytesIO(raw_bytes))
    if im.mode not in ("RGB", "RGBA"):
        im = im.convert("RGBA" if "transparency" in im.info else "RGB")

    # Composite transparent backgrounds onto white only if needed, otherwise preserve alpha.
    inset = detect_framed_inset(im)
    if inset:
        w, h = im.size
        im = im.crop((inset, inset, w - inset, h - inset))

    if im.size != TARGET_SIZE:
        im = im.resize(TARGET_SIZE, Image.Resampling.LANCZOS)

    out_png.parent.mkdir(parents=True, exist_ok=True)
    im.save(out_png, format="PNG", optimize=True)
    im.save(out_webp, format="WEBP", quality=90, method=6)


def update_html_versions(refs_to_version: dict[str, str]) -> bool:
    """Update ?v=<hash> cache-buster query strings for synced assets in index.html."""
    if not refs_to_version or not INDEX_PATH.exists():
        return False

    html = INDEX_PATH.read_text(encoding="utf-8")
    updated = html
    for ref, version in refs_to_version.items():
        pattern = re.compile(re.escape(ref) + r"(?:\?v=[A-Za-z0-9_-]+)?")
        updated = pattern.sub(f"{ref}?v={version}", updated)

    if updated != html:
        INDEX_PATH.write_text(updated, encoding="utf-8")
        return True
    return False


def update_sitemap_date() -> None:
    """Refresh <lastmod> in sitemap.xml when synced assets change."""
    if not SITEMAP_PATH.exists():
        return
    today = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%d")
    xml = SITEMAP_PATH.read_text(encoding="utf-8")
    updated = re.sub(r"<lastmod>[^<]+</lastmod>", f"<lastmod>{today}</lastmod>", xml, count=1)
    if updated != xml:
        SITEMAP_PATH.write_text(updated, encoding="utf-8")


def main() -> int:
    manifest: dict[str, Any] = {}
    if MANIFEST_PATH.exists():
        manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))

    changed_refs: dict[str, str] = {}

    for project in PROJECTS:
        pid = project["id"]
        repo = project["repo"]
        branch = get_default_branch(repo)
        rel_path, raw_bytes = fetch_upstream_icon(repo, branch, project["candidates"])
        sha256 = hashlib.sha256(raw_bytes).hexdigest()
        short_ver = sha256[:8]

        prev = manifest.get(pid, {})
        if project["kind"] == "svg":
            outputs_exist = (ROOT / project["output_svg"]).exists()
        else:
            outputs_exist = (ROOT / project["output_png"]).exists() and (ROOT / project["output_webp"]).exists()

        if prev.get("sha256") == sha256 and prev.get("path") == rel_path and outputs_exist:
            print(f"[{pid}] Up to date ({rel_path} @ {short_ver})")
            continue

        if project["kind"] == "svg":
            svg_path = ROOT / project["output_svg"]
            svg_path.parent.mkdir(parents=True, exist_ok=True)
            svg_path.write_bytes(raw_bytes)
        else:
            optimize_raster_icon(
                raw_bytes,
                ROOT / project["output_png"],
                ROOT / project["output_webp"],
            )

        manifest[pid] = {
            "repo": repo,
            "branch": branch,
            "path": rel_path,
            "sha256": sha256,
        }
        for ref in project["html_refs"]:
            changed_refs[ref] = short_ver
        print(f"[{pid}] Synced {repo}:{rel_path} -> {short_ver}")

    if changed_refs:
        MANIFEST_PATH.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
        update_html_versions(changed_refs)
        update_sitemap_date()
        print("Updated assets manifest, index.html versions, and sitemap.xml.")
    else:
        print("All project icons are already in sync.")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
