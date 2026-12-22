# TabVault — Chrome Web Store & Microsoft Edge Add-ons Listing Copy

## 1. Store Title (<= 75 chars)
`TabVault — Local Tab & Session Manager`

## 2. Short Summary (<= 132 chars)
`Local-first tab workspace & session manager with crash-recovery snapshots, Ctrl+K search, duplicate cleaner, and local backup.`

## 3. Detailed Store Description (English)

**TabVault** is a fast, local-first tab manager and session workspace built for developers, researchers, and everyday heavy browser users. Everything stays inside your browser with zero account sign-up and no New Tab page hijacking.

### Core Features
- **Popup, Side Panel & Full Workbench**: Access your tabs from the toolbar popup, Chrome/Edge native Side Panel, or a full-screen workspace without replacing your New Tab page.
- **1-Click Save & Reclaim Memory**: Save all open tabs in the current window into a named collection and optionally close them to reduce browser RAM usage.
- **Spaces & Collections**: Organize saved links into customizable Spaces and collapsible Collections. Open an entire collection in the current window or a brand new window with one click.
- **Crash-Proof Session Snapshots**: Automatic local snapshots periodically back up your open browser windows (configurable interval, default 15 minutes) so accidental closes or crashes never wipe your tabs.
- **Global Ctrl/Cmd+K Search**: Instantly search across live open tabs (jump directly to the active tab) and all saved collections.
- **Duplicate Tab Cleaner**: Detect and close duplicate URLs across open windows in one click.
- **Local Import & Backup**: Import existing tab lists locally from JSON, plain-text URL lists (OneTab format), Toby JSON exports, or browser Bookmarks HTML. Export your workspace anytime to JSON, Markdown, Bookmarks HTML, or plain-text URL list.
- **Bilingual UI (English & 简体中文)**: Automatically follows your browser language with a 1-click EN/中文 switcher.

### Free & Optional Pro Lifetime Plan
- **Free**: Unlimited tab saving, up to 3 Spaces, Ctrl+K search, latest crash-recovery snapshots, local import, and lossless JSON backup.
- **Pro Lifetime ($15 One-Time)**: Unlimited Spaces, 20-point snapshot history, 1-click cross-window Duplicate Tab Cleaner, and Markdown / Bookmarks HTML / plain-text exports.

### Privacy-First Architecture
- 100% local storage via `chrome.storage.local`.
- Zero host permissions, zero content scripts injected into websites, and zero tracking or telemetry.

---

## 4. Reviewer Permission Justifications (Copy-Paste into Store Console)

- **Single Purpose Description**:
  `TabVault organizes open browser tabs into local workspaces and collections, creates automatic local session snapshots for crash recovery, and supports local import/export of tab lists.`

- **`tabs` permission justification**:
  `Required to read the titles, URLs, favicons, and pinned states of open tabs so users can save windows into collections, jump to open tabs via Ctrl+K search, close duplicate tabs, and restore saved collections.`

- **`storage` permission justification**:
  `Required to persist user-created Spaces, saved tab collections, local crash-recovery snapshots, preferences, and optional Pro license status locally in chrome.storage.local.`

- **`alarms` permission justification**:
  `Required by the Manifest V3 service worker to periodically capture local crash-recovery session snapshots in the background (default every 15 minutes, user configurable).`

- **`sidePanel` permission justification**:
  `Required so users can open their TabVault workspace inside the browser's native Side Panel without leaving their current webpage or replacing the New Tab page.`

- **Host permissions / Remote code**:
  `None. TabVault requests zero host_permissions, injects zero content scripts into web pages, and executes zero remote code.`
