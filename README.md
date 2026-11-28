<div align="center">
  <img src="assets/site-icon.svg" width="64" height="64" alt="Juntang logo" />
  <h1>Juntang — Practical Tools &amp; Apps</h1>
  <p>
    A fast, dependency-free personal portfolio showcasing practical, privacy-minded tools for web, desktop, and Android.
  </p>

  <p>
    <a href="https://yjuntang.github.io">
      <img src="https://img.shields.io/badge/Live_Site-yjuntang.github.io-2563EB?style=flat-square" alt="Live Site" />
    </a>
    <a href="https://github.com/YJuntang/YJuntang.github.io/actions/workflows/sync-icons.yml">
      <img src="https://github.com/YJuntang/YJuntang.github.io/actions/workflows/sync-icons.yml/badge.svg" alt="Sync Project Icons" />
    </a>
  </p>

  <p>
    <a href="https://yjuntang.github.io"><strong>Visit Website</strong></a>
    ·
    <a href="#featured-projects">Projects</a>
    ·
    <a href="#project-structure">Structure</a>
    ·
    <a href="#local-development">Local Setup</a>
  </p>
</div>

---

## Highlights

- **Zero Dependencies** — Hand-crafted with semantic HTML5, modern CSS custom properties, and minimal vanilla JavaScript.
- **System-Aware Dark Mode** — Defaults to OS `prefers-color-scheme` with FOUC-free pre-paint sync, cross-tab storage sync, and WCAG AA contrast.
- **Stepped Header Blur** — Top-only multi-layer `backdrop-filter` mask with a feathered gradient scrim for smooth scrolling under the navbar.
- **Automated Icon Sync** — Daily GitHub Actions job fetches upstream project icons, auto-crops outer frames, optimizes WebP/PNG sizes, and busts asset caches.
- **Hardened & Lightweight** — Hash-verified Content Security Policy (CSP), `168×168` WebP/PNG `<picture>` icons, `1200×630` Open Graph card, and structured JSON-LD metadata.

---

## Featured Projects

| | Project | Platform | Description | Links |
| :---: | :--- | :--- | :--- | :--- |
| <img src="assets/syntax2drawio-app-icon.svg" width="28" height="28" alt="Syntax2DrawIO icon" /> | **Syntax2DrawIO** | Web / Desktop | Convert Mermaid and PlantUML diagrams into editable Draw.io files with a Tauri desktop shell. | [Web App](https://syntax2drawio.pages.dev) · [GitHub](https://github.com/YJuntang/Syntax2DrawIO) |
| <img src="assets/unlink-icon.png" width="28" height="28" alt="UnLink icon" /> | **UnLink** | Android | Kotlin privacy utility that strips tracking parameters from URLs locally before sharing. | [GitHub](https://github.com/YJuntang/UnLink) · [APK](https://github.com/YJuntang/UnLink/releases/latest) |
| <img src="assets/rent-split-icon.png" width="28" height="28" alt="RentSplit icon" /> | **RentSplit** | Android | Offline-first roommate expense sharing with Jetpack Compose UI, OCR receipt scanning, and debt settlements. | [GitHub](https://github.com/YJuntang/RentSplit) · [APK](https://github.com/YJuntang/RentSplit/releases/latest) |

---

## Project Structure

```text
.
├── index.html                        # Page markup, SEO/JSON-LD metadata, and CSP
├── css/style.css                     # Design tokens, dark mode, layout, and header blur
├── js/main.js                        # Theme toggle, navbar scroll state, and scroll reveals
├── assets/                           # Optimized app icons, site icon, and OG banner
├── scripts/sync_icons.py             # Upstream icon fetcher, auto-cropper, and WebP/PNG optimizer
├── .github/workflows/sync-icons.yml  # Daily + manual workflow to sync project icons
├── robots.txt                        # Crawler directives
└── sitemap.xml                       # Search engine sitemap
```

---

## Local Development

Preview locally with any static file server:

```bash
python3 -m http.server 4173
```

Then open [http://localhost:4173](http://localhost:4173).

### Manual Icon Sync

Icons sync automatically every day at `03:00 UTC` via GitHub Actions (or manually from the **Actions** tab). To run the sync locally:

```bash
pip install pillow
python3 scripts/sync_icons.py
```
