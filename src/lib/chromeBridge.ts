import { INITIAL_MOCK_LIVE_TABS } from '../data/mockVault';
import type { LiveTab, SavedTab, SessionSnapshot } from '../types/vault';
import { createId, isExtensionEnv } from './storage';

let mockLiveTabs: LiveTab[] = [...INITIAL_MOCK_LIVE_TABS];

export function isSaveableUrl(url?: string): boolean {
  if (!url) return false;
  return (
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('file://')
  );
}

export function normalizeUrlForDedupe(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.hash = '';
    const href = parsed.toString();
    return href.endsWith('/') ? href.slice(0, -1) : href;
  } catch {
    return url.trim();
  }
}

export function findDuplicateLiveTabs(tabs: LiveTab[]): LiveTab[] {
  const seen = new Set<string>();
  const duplicates: LiveTab[] = [];
  for (const tab of tabs) {
    const norm = normalizeUrlForDedupe(tab.url);
    if (seen.has(norm)) {
      duplicates.push(tab);
    } else {
      seen.add(norm);
    }
  }
  return duplicates;
}

export async function queryCurrentWindowTabs(): Promise<LiveTab[]> {
  if (isExtensionEnv() && chrome.tabs) {
    const raw = await chrome.tabs.query({ currentWindow: true });
    return raw
      .filter((t) => typeof t.id === 'number' && isSaveableUrl(t.url))
      .map((t) => ({
        id: t.id as number,
        windowId: t.windowId,
        title: t.title || t.url || 'Untitled Tab',
        url: t.url || '',
        favIconUrl: t.favIconUrl || '',
        active: Boolean(t.active),
        pinned: Boolean(t.pinned),
        discarded: Boolean(t.discarded),
      }));
  }
  return [...mockLiveTabs];
}

export async function queryAllOpenTabs(): Promise<LiveTab[]> {
  if (isExtensionEnv() && chrome.tabs) {
    const raw = await chrome.tabs.query({});
    return raw
      .filter((t) => typeof t.id === 'number' && isSaveableUrl(t.url))
      .map((t) => ({
        id: t.id as number,
        windowId: t.windowId,
        title: t.title || t.url || 'Untitled Tab',
        url: t.url || '',
        favIconUrl: t.favIconUrl || '',
        active: Boolean(t.active),
        pinned: Boolean(t.pinned),
        discarded: Boolean(t.discarded),
      }));
  }
  return [...mockLiveTabs];
}

export async function focusLiveTab(tab: LiveTab): Promise<void> {
  if (isExtensionEnv() && chrome.tabs) {
    await chrome.tabs.update(tab.id, { active: true });
    if (chrome.windows && tab.windowId) {
      await chrome.windows.update(tab.windowId, { focused: true });
    }
    return;
  }
  mockLiveTabs = mockLiveTabs.map((t) => ({ ...t, active: t.id === tab.id }));
}

export async function closeLiveTabs(tabIds: number[]): Promise<number> {
  if (tabIds.length === 0) return 0;
  if (isExtensionEnv() && chrome.tabs) {
    await chrome.tabs.remove(tabIds);
    return tabIds.length;
  }
  const idSet = new Set(tabIds);
  const before = mockLiveTabs.length;
  mockLiveTabs = mockLiveTabs.filter((t) => !idSet.has(t.id));
  return before - mockLiveTabs.length;
}

/**
 * Delegates safe tab closing (with optional workbench tab guard) to the MV3 Service Worker
 * so Popup unmounting on focus change never interrupts closing or kills the browser window.
 */
export async function closeTabsSafely(
  tabIds: number[],
  ensureDashboard = false
): Promise<number> {
  if (tabIds.length === 0) return 0;
  if (isExtensionEnv()) {
    try {
      const res = (await chrome.runtime.sendMessage({
        type: 'TABVAULT_CLOSE_TABS_SAFELY',
        tabIds,
        ensureDashboard,
      })) as { ok: boolean; closedCount?: number };
      if (res?.ok && typeof res.closedCount === 'number') {
        return res.closedCount;
      }
    } catch {
      // Fallback to direct tab close below
    }
  }
  return closeLiveTabs(tabIds);
}

export async function openSavedTab(url: string, background = false): Promise<void> {
  if (isExtensionEnv() && chrome.tabs) {
    await chrome.tabs.create({ url, active: !background });
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export async function openTabCollection(
  tabs: SavedTab[],
  inNewWindow = false
): Promise<number> {
  const validUrls = tabs.map((t) => t.url).filter(isSaveableUrl);
  if (validUrls.length === 0) return 0;

  if (isExtensionEnv() && chrome.tabs) {
    if (inNewWindow && chrome.windows) {
      await chrome.windows.create({ url: validUrls, focused: true });
    } else {
      for (let i = 0; i < validUrls.length; i++) {
        await chrome.tabs.create({ url: validUrls[i], active: i === 0 });
      }
    }
    return validUrls.length;
  }

  // Web preview mode: add restored tabs into simulated open window
  const nextBaseId = Date.now();
  const added: LiveTab[] = tabs.map((t, i) => ({
    id: nextBaseId + i,
    windowId: 1,
    title: t.title,
    url: t.url,
    favIconUrl: t.favIconUrl,
    active: i === 0,
    pinned: false,
  }));
  mockLiveTabs = [...added, ...mockLiveTabs];
  return validUrls.length;
}

export type DashboardModalTarget = '' | 'import' | 'snapshots' | 'settings' | 'pro';

export async function openWorkbenchDashboard(
  modal: DashboardModalTarget = ''
): Promise<void> {
  if (isExtensionEnv()) {
    try {
      await chrome.runtime.sendMessage({ type: 'TABVAULT_OPEN_DASHBOARD', modal });
      return;
    } catch {
      const params = new URLSearchParams({ mode: 'dashboard' });
      if (modal) params.set('modal', modal);
      const url = chrome.runtime.getURL(`index.html?${params.toString()}`);
      await chrome.tabs.create({ url });
      return;
    }
  }
  const url = new URL(window.location.href);
  url.searchParams.set('mode', 'dashboard');
  if (modal) {
    url.searchParams.set('modal', modal);
  } else {
    url.searchParams.delete('modal');
  }
  window.history.replaceState({}, '', url.toString());
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export async function openSidePanelView(): Promise<boolean> {
  if (isExtensionEnv() && chrome.sidePanel && chrome.windows) {
    try {
      const win = await chrome.windows.getCurrent();
      if (win.id !== undefined) {
        await chrome.sidePanel.open({ windowId: win.id });
        return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

export async function triggerManualSnapshot(
  label: string,
  fallbackLiveTabs: LiveTab[]
): Promise<SessionSnapshot | null> {
  if (isExtensionEnv()) {
    try {
      const res = (await chrome.runtime.sendMessage({
        type: 'TABVAULT_TAKE_SNAPSHOT',
        label,
      })) as { ok: boolean; snapshot?: SessionSnapshot };
      if (res?.ok && res.snapshot) {
        return res.snapshot;
      }
    } catch {
      // Fallback below
    }
  }

  if (fallbackLiveTabs.length === 0) return null;
  const now = new Date();
  return {
    id: createId('snapshot'),
    label:
      label.trim() ||
      `Manual Snapshot · ${now.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })}`,
    trigger: 'manual',
    createdAt: now.toISOString(),
    windowCount: new Set(fallbackLiveTabs.map((t) => t.windowId)).size || 1,
    tabCount: fallbackLiveTabs.length,
    tabs: fallbackLiveTabs.map((t) => ({
      id: createId('st'),
      title: t.title,
      url: t.url,
      favIconUrl: t.favIconUrl,
      pinned: t.pinned,
      windowIndex: 1,
      savedAt: now.toISOString(),
    })),
  };
}

export function resetMockLiveTabsIfEmpty(): void {
  if (!isExtensionEnv() && mockLiveTabs.length === 0) {
    mockLiveTabs = [...INITIAL_MOCK_LIVE_TABS];
  }
}
