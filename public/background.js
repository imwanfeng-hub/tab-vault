/**
 * TabVault Background Service Worker (Manifest V3)
 * - Automatic crash-recovery snapshots every 15 minutes via chrome.alarms
 * - Live open-tab badge counter on the extension icon
 * - Keyboard shortcut handlers (Alt+Shift+T / Alt+Shift+S)
 * - Atomic save-and-close tab helper so Popup dismissal never interrupts closing
 * - 100% local storage — zero network calls or telemetry
 */

const SNAPSHOT_ALARM = 'tabvault-auto-snapshot';
const VAULT_KEY = 'tabvault_data_v1';
const SNAPSHOTS_KEY = 'tabvault_snapshots_v1';
const SETTINGS_KEY = 'tabvault_settings_v1';
const MAX_STORED_SNAPSHOTS = 20;

function isSaveableUrl(url) {
  if (!url) return false;
  return (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('file://')
  );
}

function normalizeUrlForDedupe(url) {
  try {
    const parsed = new URL(url);
    parsed.hash = '';
    const href = parsed.toString();
    return href.endsWith('/') ? href.slice(0, -1) : href;
  } catch {
    return (url || '').trim();
  }
}

function getSafeFavicon(favIconUrl) {
  const clean = (favIconUrl || '').trim();
  if (
    clean.startsWith('https://') ||
    clean.startsWith('http://') ||
    clean.startsWith('data:image/')
  ) {
    return clean;
  }
  return '';
}

function createId(prefix) {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

async function getSettings() {
  try {
    const res = await chrome.storage.local.get(SETTINGS_KEY);
    return {
      autoSnapshotEnabled: true,
      snapshotIntervalMin: 15,
      showBadgeCount: true,
      ignorePinnedOnSave: true,
      dedupeOnSave: true,
      ...(res[SETTINGS_KEY] || {}),
    };
  } catch {
    return {
      autoSnapshotEnabled: true,
      snapshotIntervalMin: 15,
      showBadgeCount: true,
      ignorePinnedOnSave: true,
      dedupeOnSave: true,
    };
  }
}

async function updateBadge() {
  try {
    const settings = await getSettings();
    if (!settings.showBadgeCount) {
      await chrome.action.setBadgeText({ text: '' });
      return;
    }
    const tabs = await chrome.tabs.query({ currentWindow: true });
    const count = tabs.filter((t) => isSaveableUrl(t.url)).length;
    await chrome.action.setBadgeText({ text: count > 0 ? String(count) : '' });
    await chrome.action.setBadgeBackgroundColor({ color: '#10b981' });
    if (chrome.action.setBadgeTextColor) {
      await chrome.action.setBadgeTextColor({ color: '#042f2e' });
    }
  } catch {
    // Ignore transient window focus errors
  }
}

async function captureSessionSnapshot(trigger = 'auto', customLabel = '') {
  try {
    const windows = await chrome.windows.getAll({ populate: true });
    const capturedTabs = [];
    let windowCount = 0;

    for (const win of windows) {
      const valid = (win.tabs || []).filter((t) => isSaveableUrl(t.url));
      if (valid.length === 0) continue;
      windowCount += 1;
      for (const t of valid) {
        capturedTabs.push({
          id: createId('snap'),
          title: t.title || t.url || 'Untitled Tab',
          url: t.url,
          favIconUrl: getSafeFavicon(t.favIconUrl),
          pinned: Boolean(t.pinned),
          windowIndex: windowCount,
          savedAt: new Date().toISOString(),
        });
      }
    }

    if (capturedTabs.length === 0) return null;

    const fingerprint = capturedTabs.map((t) => t.url).sort().join('|');
    const existingRes = await chrome.storage.local.get(SNAPSHOTS_KEY);
    const existing = Array.isArray(existingRes[SNAPSHOTS_KEY])
      ? existingRes[SNAPSHOTS_KEY]
      : [];

    // Avoid duplicate consecutive auto snapshots when tabs haven't changed
    if (
      trigger === 'auto' &&
      existing.length > 0 &&
      existing[0].fingerprint === fingerprint
    ) {
      return existing[0];
    }

    const now = new Date();
    const snapshot = {
      id: `snapshot_${Date.now()}`,
      label:
        customLabel ||
        (trigger === 'manual'
          ? `Manual Snapshot (${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`
          : `Auto Snapshot · ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`),
      trigger,
      createdAt: now.toISOString(),
      windowCount,
      tabCount: capturedTabs.length,
      fingerprint,
      tabs: capturedTabs,
    };

    const next = [snapshot, ...existing].slice(0, MAX_STORED_SNAPSHOTS);
    await chrome.storage.local.set({ [SNAPSHOTS_KEY]: next });
    return snapshot;
  } catch {
    return null;
  }
}

/**
 * Saves the current window's tabs into a real Vault Collection (used by Alt+Shift+S shortcut).
 */
async function quickSaveCurrentWindowToVault() {
  const settings = await getSettings();
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const targetTabs = tabs.filter(
    (t) => isSaveableUrl(t.url) && !(settings.ignorePinnedOnSave && t.pinned)
  );
  if (targetTabs.length === 0) return null;

  const seen = new Set();
  const now = new Date();
  const nowIso = now.toISOString();
  const savedTabs = [];

  for (const t of targetTabs) {
    const norm = normalizeUrlForDedupe(t.url);
    if (settings.dedupeOnSave && seen.has(norm)) continue;
    seen.add(norm);
    savedTabs.push({
      id: createId('tab'),
      title: t.title || t.url || 'Untitled Tab',
      url: t.url,
      favIconUrl: getSafeFavicon(t.favIconUrl),
      savedAt: nowIso,
    });
  }

  if (savedTabs.length === 0) return null;

  const storedRes = await chrome.storage.local.get(VAULT_KEY);
  const currentVault = storedRes[VAULT_KEY] && Array.isArray(storedRes[VAULT_KEY].spaces)
    ? storedRes[VAULT_KEY]
    : {
        spaces: [
          {
            id: 'space_work',
            name: 'Work',
            icon: '🚀',
            color: 'emerald',
            createdAt: nowIso,
          },
          {
            id: 'space_research',
            name: 'Research',
            icon: '🧠',
            color: 'cyan',
            createdAt: nowIso,
          },
          {
            id: 'space_reading',
            name: 'Read Later',
            icon: '📚',
            color: 'amber',
            createdAt: nowIso,
          },
        ],
        collections: [],
      };

  const targetSpaceId = currentVault.spaces[0]?.id || 'space_work';
  const label = `Quick Save · ${now.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })} ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;

  const newCollection = {
    id: createId('col'),
    spaceId: targetSpaceId,
    name: label,
    description: 'Saved via keyboard shortcut',
    createdAt: nowIso,
    updatedAt: nowIso,
    tabs: savedTabs,
  };

  await chrome.storage.local.set({
    [VAULT_KEY]: {
      spaces: currentVault.spaces,
      collections: [newCollection, ...(currentVault.collections || [])],
    },
  });

  return newCollection;
}

async function ensureSnapshotAlarm() {
  const settings = await getSettings();
  await chrome.alarms.clear(SNAPSHOT_ALARM);
  if (settings.autoSnapshotEnabled) {
    chrome.alarms.create(SNAPSHOT_ALARM, {
      periodInMinutes: Math.max(5, Number(settings.snapshotIntervalMin) || 15),
    });
  }
}

async function openDashboardTab(modal = '', preferredWindowId = undefined) {
  const params = new URLSearchParams({ mode: 'dashboard' });
  if (modal) params.set('modal', modal);
  const dashboardUrl = chrome.runtime.getURL(`index.html?${params.toString()}`);

  const queryFilter = { url: `${chrome.runtime.getURL('index.html')}*` };
  if (typeof preferredWindowId === 'number') {
    queryFilter.windowId = preferredWindowId;
  }

  const existing = await chrome.tabs.query(queryFilter);
  const existingDashboard = existing.find(
    (t) => t.url && !t.url.includes('mode=popup') && !t.url.includes('mode=sidepanel')
  );

  if (existingDashboard && existingDashboard.id) {
    if (modal) {
      await chrome.tabs.update(existingDashboard.id, { active: true, url: dashboardUrl });
    } else {
      await chrome.tabs.update(existingDashboard.id, { active: true });
    }
    if (existingDashboard.windowId) {
      await chrome.windows.update(existingDashboard.windowId, { focused: true });
    }
    return existingDashboard;
  }

  const createOpts = { url: dashboardUrl, active: true };
  if (typeof preferredWindowId === 'number') {
    createOpts.windowId = preferredWindowId;
  }
  return chrome.tabs.create(createOpts);
}

/**
 * Closes target tabs safely from the Service Worker so closing cannot be interrupted
 * by Popup unmounting and never accidentally closes the user's entire browser window.
 */
async function closeTabsSafely(tabIds, ensureDashboard = false) {
  if (!Array.isArray(tabIds) || tabIds.length === 0) return 0;

  // Determine the window of the tabs being closed
  let targetWindowId;
  try {
    const firstTab = await chrome.tabs.get(tabIds[0]);
    targetWindowId = firstTab.windowId;
  } catch {
    targetWindowId = undefined;
  }

  if (ensureDashboard) {
    await openDashboardTab('', targetWindowId);
  } else if (typeof targetWindowId === 'number') {
    // Even in dashboard/sidepanel mode, make sure at least 1 tab remains in that window
    const windowTabs = await chrome.tabs.query({ windowId: targetWindowId });
    const closingSet = new Set(tabIds);
    const remaining = windowTabs.filter((t) => typeof t.id === 'number' && !closingSet.has(t.id));
    if (remaining.length === 0) {
      await openDashboardTab('', targetWindowId);
    }
  }

  // Only remove tabs that still exist
  const validIds = [];
  for (const id of tabIds) {
    try {
      await chrome.tabs.get(id);
      validIds.push(id);
    } catch {
      // Tab already closed
    }
  }

  if (validIds.length > 0) {
    await chrome.tabs.remove(validIds);
  }
  await updateBadge();
  return validIds.length;
}

chrome.runtime.onInstalled.addListener(async () => {
  await ensureSnapshotAlarm();
  await updateBadge();
  await captureSessionSnapshot('auto', 'Initial Session Snapshot');
});

chrome.runtime.onStartup.addListener(async () => {
  await ensureSnapshotAlarm();
  await updateBadge();
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === SNAPSHOT_ALARM) {
    await captureSessionSnapshot('auto');
  }
});

chrome.tabs.onCreated.addListener(updateBadge);
chrome.tabs.onRemoved.addListener(updateBadge);
chrome.tabs.onUpdated.addListener((_tabId, info) => {
  if (info.status === 'complete' || info.url) {
    updateBadge();
  }
});
chrome.windows.onFocusChanged.addListener(updateBadge);

chrome.commands.onCommand.addListener(async (command) => {
  if (command === 'open-workbench') {
    await openDashboardTab();
  } else if (command === 'quick-save-window') {
    await quickSaveCurrentWindowToVault();
    await openDashboardTab();
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || typeof message !== 'object') return false;

  if (message.type === 'TABVAULT_TAKE_SNAPSHOT') {
    captureSessionSnapshot('manual', message.label || '')
      .then((snapshot) => sendResponse({ ok: true, snapshot }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }

  if (message.type === 'TABVAULT_OPEN_DASHBOARD') {
    openDashboardTab(typeof message.modal === 'string' ? message.modal : '')
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }

  if (message.type === 'TABVAULT_CLOSE_TABS_SAFELY') {
    closeTabsSafely(message.tabIds, Boolean(message.ensureDashboard))
      .then((closedCount) => sendResponse({ ok: true, closedCount }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }

  if (message.type === 'TABVAULT_REFRESH_SETTINGS') {
    Promise.all([ensureSnapshotAlarm(), updateBadge()])
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }

  return false;
});
