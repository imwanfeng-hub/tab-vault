# TabVault — Local-First Tab Manager & Workspace Organizer

> **The fast, privacy-first alternative to Toby & OneTab — no New-Tab hijack, no account required, no monthly subscription.**

## Highlights
- **Non-Invasive Tri-Mode UX (Option A)**: Toolbar Quick Popup + Chrome/Edge Native Side Panel + Full-Screen Workbench (`Ctrl/Cmd+K` global search).
- **1-Click Migration Engine**: Auto-detects and imports **Toby JSON**, **OneTab Text**, **Chrome/Edge Bookmarks HTML**, and **TabVault JSON**.
- **Crash-Proof Session Snapshots**: Manifest V3 `chrome.alarms` background snapshots preserve open windows locally every 15 minutes.
- **Zero Host Permissions**: Only requests `tabs`, `storage`, `alarms`, and `sidePanel` — zero content scripts, zero tracking.
- **One-Time Lifetime Pro ($15 via Creem)**: Demo key `DEMO-PRO-2026` built in for instant local verification.

## Quick Start

```bash
npm install
npm run dev        # Web preview mode on http://localhost:5176 (Dashboard / Side Panel / Popup switcher)
npm run build      # Generates PNG icons + TypeScript check + Vite build into dist/
npm run package    # Builds + generates store assets + packages Chrome & Edge release zips
```

## Load Unpacked in Chrome / Edge
1. Run `npm run build`.
2. Open `chrome://extensions` (or `edge://extensions`) and enable **Developer mode**.
3. Click **Load unpacked** and select the `dist/` folder.
