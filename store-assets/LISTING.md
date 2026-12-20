# TabVault — Chrome Web Store & Microsoft Edge Add-ons Listing Copy

## 1. Store Title (<= 75 chars)
`TabVault — Local Tab Manager & Toby/OneTab Alternative`

## 2. Short Summary (<= 132 chars)
`Local-first tab workspaces, crash-proof snapshots, Cmd+K tab search & 1-click Toby/OneTab import. No new-tab hijack or subscription.`

## 3. Detailed Store Description (English)

Tired of tab managers that hijack your New Tab page, lose your sessions on crash, or lock your own bookmarks behind $72+/year subscriptions?

**TabVault** is a fast, local-first tab manager and workspace organizer built for developers, researchers, and heavy browser users.

### Why Switch to TabVault?
- **Zero New-Tab Hijack**: Keep your favorite New Tab page. Use TabVault via the sleek Toolbar Popup, native Browser Side Panel, or full-screen Workbench.
- **1-Click Save & Reclaim RAM**: Save your entire window into a named collection and close tabs in one click to instantly free browser memory.
- **Instant Toby, OneTab & Chrome Migration (100% Free)**: Drop in your Toby JSON export, OneTab URL list, or Chrome/Edge Bookmarks HTML and organize everything in seconds.
- **Crash-Proof Session Snapshots**: Quiet local snapshots automatically back up your open windows every 15 minutes so accidental closes or browser crashes never destroy your work.
- **Global Ctrl/Cmd+K Search**: Search across both live open tabs (jump directly to any tab) and every saved collection in milliseconds.
- **1-Click Duplicate Tab Cleaner**: Instantly spot and close duplicate URLs cluttering your windows.
- **100% Local & Private**: Zero account sign-up, zero cloud servers, zero website injection, and zero tracking. Export anytime to lossless JSON, Markdown (Obsidian/Notion), Bookmarks HTML, or OneTab text.

### Transparent Pricing — No Subscription Trap
- **Free Forever**: Unlimited tab saving, up to 3 Spaces, Ctrl+K search, latest crash snapshots, lossless JSON backup, and full Toby/OneTab/Chrome import.
- **Pro Lifetime ($15 One-Time)**: Unlimited Spaces, 20-point Crash Recovery Time Machine, 1-click Duplicate Cleaner, and Markdown / Bookmarks HTML / OneTab exports. Pay once, own forever.

---

## 4. Reviewer Permission Justifications (Copy-Paste into Store Console)

- **Single Purpose Description**:
  `TabVault organizes open browser tabs into local workspaces/collections, performs automatic local session snapshots for crash recovery, and imports/exports tab lists locally.`

- **`tabs` permission justification**:
  `Required to read the titles, URLs, favicons, and pinned states of open tabs so users can save windows into collections, switch to open tabs via Ctrl+K search, close duplicates, and restore saved collections.`

- **`storage` permission justification**:
  `Required to store user-created Spaces, saved tab collections, local crash-recovery snapshots, settings, and optional Pro license status locally in chrome.storage.local.`

- **`alarms` permission justification**:
  `Required by the Manifest V3 service worker to periodically capture local crash-recovery session snapshots in the background (default every 15 minutes, user configurable).`

- **`sidePanel` permission justification**:
  `Required to allow users to open their TabVault workspace inside the browser's native Side Panel without leaving their current webpage or hijacking the New Tab page.`

- **Host permissions / Remote code**:
  `None. TabVault requests zero host_permissions, injects zero content scripts into web pages, and executes zero remote code.`

---

## 5. Reviewer Demo Pro Key
For Chrome Web Store & Microsoft Edge Add-ons reviewers evaluating Pro features:
- Click **"$15 Pro"** in the popup or sidebar → Enter **`DEMO-PRO-2026`** → Click **Activate** to unlock all Pro features locally.

## 6. Keywords / Tags (Edge Add-ons & SEO)
`tab manager`, `toby alternative`, `onetab alternative`, `session manager`, `crash recovery`, `save tabs`, `tab workspace`, `duplicate tab cleaner`, `local first`, `side panel`
