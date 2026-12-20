/**
 * TabVault Background Service Worker (Manifest V3)
 * - Automatic crash-recovery snapshots every 15 minutes via chrome.alarms
 * - Live open-tab badge counter on the extension icon
 * - Keyboard shortcut handlers (Alt+Shift+T / Alt+Shift+S)
 * - 100% local storage — zero network calls or telemetry
 */

const SNAPSHOT_ALARM = 'tabvault-auto-snapshot';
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

async function getSettings() {
  try {
    const res = await chrome.storage.local.get(SETTINGS_KEY);
    return {
      autoSnapshotEnabled: true,
      snapshotIntervalMin: 15,
      showBadgeCount: true,
      ignorePinnedOnSave: true,
      ...(res[SETTINGS_KEY] || {}),
    };
  } catch {
    return {
      autoSnapshotEnabled: true,
      snapshotIntervalMin: 15,
      showBadgeCount: true,
      ignorePinnedOnSave: true,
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
          id: `snap_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          title: t.title || t.url || 'Untitled Tab',
          url: t.url,
          favIconUrl: t.favIconUrl || '',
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

async function ensureSnapshotAlarm() {
  const settings = await getSettings();
  await chrome.alarms.clear(SNAPSHOT_ALARM);
  if (settings.autoSnapshotEnabled) {
    chrome.alarms.create(SNAPSHOT_ALARM, {
      periodInMinutes: Math.max(5, Number(settings.snapshotIntervalMin) || 15),
    });
  }
}

async function openDashboardTab() {
  const dashboardUrl = chrome.runtime.getURL('index.html?mode=dashboard');
  const existing = await chrome.tabs.query({ url: `${chrome.runtime.getURL('index.html')}*` });
  if (existing.length > 0 && existing[0].id) {
    await chrome.tabs.update(existing[0].id, { active: true });
    if (existing[0].windowId) {
      await chrome.windows.update(existing[0].windowId, { focused: true });
    }
    return;
  }
  await chrome.tabs.create({ url: dashboardUrl });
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
    await captureSessionSnapshot('manual', 'Quick Shortcut Snapshot');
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
    openDashboardTab()
      .then(() => sendResponse({ ok: true }))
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
