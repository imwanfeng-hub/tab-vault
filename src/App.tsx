import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Archive,
  CopyCheck,
  Crown,
  FolderDown,
  FolderPlus,
  History,
  Layers,
  LayoutGrid,
  Monitor,
  PanelRight,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CollectionCard } from './components/CollectionCard';
import { CommandPalette } from './components/CommandPalette';
import { Favicon } from './components/Favicon';
import { ImportModal } from './components/ImportModal';
import { ProModal } from './components/ProModal';
import { QuickPopup } from './components/QuickPopup';
import { SettingsModal } from './components/SettingsModal';
import { SnapshotsModal } from './components/SnapshotsModal';
import { Toast, type ToastMessage } from './components/Toast';
import {
  closeLiveTabs,
  closeTabsSafely,
  findDuplicateLiveTabs,
  focusLiveTab,
  normalizeUrlForDedupe,
  openSavedTab,
  openSidePanelView,
  openTabCollection,
  openWorkbenchDashboard,
  queryAllOpenTabs,
  queryCurrentWindowTabs,
  resetMockLiveTabsIfEmpty,
  triggerManualSnapshot,
} from './lib/chromeBridge';
import {
  exportVaultToBookmarksHtml,
  exportVaultToJson,
  exportVaultToMarkdown,
  exportVaultToOneTabText,
} from './lib/exporter';
import { parseAndMergeImport } from './lib/importer';
import { revalidateProLicense } from './lib/license';
import {
  createId,
  DEFAULT_LICENSE_STATE,
  DEFAULT_SETTINGS,
  FREE_MAX_SPACES,
  getDomain,
  getFaviconFallback,
  isExtensionEnv,
  LICENSE_KEY,
  loadLicenseState,
  loadSettings,
  loadSnapshots,
  loadVaultData,
  saveSettings,
  saveSnapshots,
  saveVaultData,
  SETTINGS_KEY,
  SNAPSHOTS_KEY,
  VAULT_KEY,
} from './lib/storage';
import type {
  LicenseState,
  LiveTab,
  SavedTab,
  SessionSnapshot,
  SpaceColor,
  TabCollection,
  VaultData,
  VaultSettings,
  ViewMode,
  WorkspaceSpace,
} from './types/vault';

const SPACE_EMOJIS = ['🚀', '🧠', '📚', '🎨', '💼', '⚡', '🛠️', '🌱', '🎯', '🔥'];
const SPACE_COLORS: SpaceColor[] = ['emerald', 'cyan', 'indigo', 'amber', 'violet', 'rose'];

function detectInitialMode(): ViewMode {
  const params = new URLSearchParams(window.location.search);
  const explicit = params.get('mode');
  if (explicit === 'popup' || explicit === 'sidepanel' || explicit === 'dashboard') {
    return explicit;
  }
  if (isExtensionEnv() && window.innerWidth <= 440) {
    return 'popup';
  }
  return 'dashboard';
}

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>(detectInitialMode);
  const [vault, setVault] = useState<VaultData>({ spaces: [], collections: [] });
  const [liveTabs, setLiveTabs] = useState<LiveTab[]>([]);
  const [allOpenTabs, setAllOpenTabs] = useState<LiveTab[]>([]);
  const [snapshots, setSnapshots] = useState<SessionSnapshot[]>([]);
  const [settings, setSettings] = useState<VaultSettings>(DEFAULT_SETTINGS);
  const [license, setLicense] = useState<LicenseState>(DEFAULT_LICENSE_STATE);
  const [loading, setLoading] = useState(true);

  const [activeSpaceId, setActiveSpaceId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showLiveStrip, setShowLiveStrip] = useState(true);

  // Modals
  const [cmdOpen, setCmdOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [snapshotsOpen, setSnapshotsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [proOpen, setProOpen] = useState(false);

  // Quick inline Space creation
  const [creatingSpace, setCreatingSpace] = useState(false);
  const [newSpaceName, setNewSpaceName] = useState('');

  // Quick Save naming
  const [quickColName, setQuickColName] = useState('');

  // Toast
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback(
    (text: string, type: ToastMessage['type'] = 'success') => {
      const id = String(Date.now());
      setToast({ id, text, type });
      setTimeout(() => {
        setToast((curr) => (curr?.id === id ? null : curr));
      }, 3400);
    },
    []
  );

  const refreshLiveTabs = useCallback(async () => {
    const [currTabs, allTabs] = await Promise.all([
      queryCurrentWindowTabs(),
      queryAllOpenTabs(),
    ]);
    setLiveTabs(currTabs);
    setAllOpenTabs(allTabs);
  }, []);

  // Initial load + URL deep-link modal + 7-day silent Creem license revalidation
  useEffect(() => {
    let active = true;
    (async () => {
      const [v, s, st, lic, live, all] = await Promise.all([
        loadVaultData(),
        loadSnapshots(),
        loadSettings(),
        loadLicenseState(),
        queryCurrentWindowTabs(),
        queryAllOpenTabs(),
      ]);
      if (!active) return;
      setVault(v);
      setSnapshots(s);
      setSettings(st);
      setLicense(lic);
      setLiveTabs(live);
      setAllOpenTabs(all);
      setLoading(false);

      // Handle deep-linked modal parameter (e.g. opened from Toolbar Popup -> Workbench)
      const params = new URLSearchParams(window.location.search);
      const modal = params.get('modal');
      if (modal === 'import') setImportOpen(true);
      if (modal === 'snapshots') setSnapshotsOpen(true);
      if (modal === 'settings') setSettingsOpen(true);
      if (modal === 'pro') setProOpen(true);
      if (modal) {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('modal');
        window.history.replaceState({}, '', cleanUrl.toString());
      }

      // Silent 7-day background license revalidation (fail-open offline)
      if (lic.isPro && lic.provider === 'creem') {
        const reval = await revalidateProLicense(lic);
        if (!active) return;
        if (reval.changed) {
          setLicense(reval.licenseState);
          if (reval.revoked) {
            showToast('Your Pro license is no longer active and has reverted to Free.', 'info');
          }
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [showToast]);

  // Real-time cross-view synchronization via chrome.storage.onChanged
  // Keeps Popup, Side Panel, Workbench, and Background Service Worker always consistent
  useEffect(() => {
    if (!isExtensionEnv() || !chrome.storage?.onChanged) return;
    const onStorageChange = (
      changes: Record<string, chrome.storage.StorageChange>,
      areaName: string
    ) => {
      if (areaName !== 'local') return;
      if (changes[VAULT_KEY]?.newValue) {
        const nextVault = changes[VAULT_KEY].newValue as VaultData;
        if (Array.isArray(nextVault.spaces) && Array.isArray(nextVault.collections)) {
          setVault(nextVault);
        }
      }
      if (changes[SNAPSHOTS_KEY]?.newValue) {
        const nextSnaps = changes[SNAPSHOTS_KEY].newValue as SessionSnapshot[];
        if (Array.isArray(nextSnaps)) {
          setSnapshots(nextSnaps);
        }
      }
      if (changes[SETTINGS_KEY]?.newValue) {
        setSettings({
          ...DEFAULT_SETTINGS,
          ...(changes[SETTINGS_KEY].newValue as Partial<VaultSettings>),
        });
      }
      if (changes[LICENSE_KEY]?.newValue) {
        setLicense({
          ...DEFAULT_LICENSE_STATE,
          ...(changes[LICENSE_KEY].newValue as Partial<LicenseState>),
        });
      }
    };
    chrome.storage.onChanged.addListener(onStorageChange);
    return () => {
      chrome.storage.onChanged.removeListener(onStorageChange);
    };
  }, []);

  // Listen for live tab changes inside real extension (filtered + debounced)
  useEffect(() => {
    if (!isExtensionEnv() || !chrome.tabs) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const scheduleRefresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        refreshLiveTabs();
      }, 150);
    };
    const onUpdated = (_tabId: number, changeInfo: chrome.tabs.TabChangeInfo) => {
      if (
        changeInfo.status === 'complete' ||
        changeInfo.url ||
        changeInfo.title ||
        changeInfo.pinned !== undefined
      ) {
        scheduleRefresh();
      }
    };
    chrome.tabs.onCreated.addListener(scheduleRefresh);
    chrome.tabs.onRemoved.addListener(scheduleRefresh);
    chrome.tabs.onUpdated.addListener(onUpdated);
    chrome.windows?.onFocusChanged?.addListener(scheduleRefresh);
    return () => {
      if (timer) clearTimeout(timer);
      chrome.tabs.onCreated.removeListener(scheduleRefresh);
      chrome.tabs.onRemoved.removeListener(scheduleRefresh);
      chrome.tabs.onUpdated.removeListener(onUpdated);
      chrome.windows?.onFocusChanged?.removeListener(scheduleRefresh);
    };
  }, [refreshLiveTabs]);

  // Global Cmd/Ctrl+K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const persistVault = useCallback(async (next: VaultData) => {
    setVault(next);
    await saveVaultData(next);
  }, []);

  const duplicateTabs = useMemo(
    () => findDuplicateLiveTabs(allOpenTabs),
    [allOpenTabs]
  );

  const totalSavedTabs = useMemo(
    () => vault.collections.reduce((sum, c) => sum + c.tabs.length, 0),
    [vault.collections]
  );

  const filteredCollections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vault.collections
      .filter((col) => activeSpaceId === 'all' || col.spaceId === activeSpaceId)
      .map((col) => {
        if (!q) return col;
        const nameMatch = col.name.toLowerCase().includes(q);
        const matchingTabs = col.tabs.filter(
          (t) =>
            t.title.toLowerCase().includes(q) || t.url.toLowerCase().includes(q)
        );
        if (nameMatch) return col;
        if (matchingTabs.length > 0) return { ...col, tabs: matchingTabs };
        return null;
      })
      .filter((c): c is TabCollection => Boolean(c));
  }, [vault.collections, activeSpaceId, searchQuery]);

  // Core Actions
  const handleSaveWindow = useCallback(
    async (opts: { spaceId: string; collectionName: string; closeTabs: boolean }) => {
      const targetTabs = liveTabs.filter(
        (t) => !(settings.ignorePinnedOnSave && t.pinned)
      );
      if (targetTabs.length === 0) {
        showToast('No saveable open tabs found in this window.', 'info');
        return;
      }

      const seen = new Set<string>();
      const savedTabs: SavedTab[] = [];
      const nowIso = new Date().toISOString();

      for (const t of targetTabs) {
        const norm = normalizeUrlForDedupe(t.url);
        if (settings.dedupeOnSave && seen.has(norm)) continue;
        seen.add(norm);
        savedTabs.push({
          id: createId('tab'),
          title: t.title || getDomain(t.url),
          url: t.url,
          favIconUrl: getFaviconFallback(t.url, t.favIconUrl),
          savedAt: nowIso,
        });
      }

      const defaultTitle = `Session · ${new Date().toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      })} ${new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })}`;

      const targetSpaceId =
        opts.spaceId && opts.spaceId !== 'all'
          ? opts.spaceId
          : vault.spaces[0]?.id || 'space_default';

      const newCollection: TabCollection = {
        id: createId('col'),
        spaceId: targetSpaceId,
        name: opts.collectionName || defaultTitle,
        createdAt: nowIso,
        updatedAt: nowIso,
        tabs: savedTabs,
      };

      await persistVault({
        ...vault,
        collections: [newCollection, ...vault.collections],
      });

      if (opts.closeTabs) {
        // Delegate closing to the Service Worker so Popup dismissal never interrupts closing
        // and the browser window is never closed accidentally.
        const shouldEnsureDashboard = isExtensionEnv() && viewMode === 'popup';
        await closeTabsSafely(
          targetTabs.map((t) => t.id),
          shouldEnsureDashboard
        );
        await refreshLiveTabs();
      }

      setQuickColName('');
      showToast(
        opts.closeTabs
          ? `Saved ${savedTabs.length} tabs & cleared window memory!`
          : `Saved ${savedTabs.length} tabs to "${newCollection.name}".`
      );
    },
    [liveTabs, settings, vault, persistVault, viewMode, refreshLiveTabs, showToast]
  );

  const handleSaveSingleLiveTab = useCallback(
    async (tab: LiveTab) => {
      const nowIso = new Date().toISOString();
      const targetSpaceId =
        activeSpaceId !== 'all' ? activeSpaceId : vault.spaces[0]?.id || 'space_default';
      const quickBucketName = 'Quick Saved Tabs';

      const existing = vault.collections.find(
        (c) => c.spaceId === targetSpaceId && c.name === quickBucketName
      );

      const newSaved: SavedTab = {
        id: createId('tab'),
        title: tab.title,
        url: tab.url,
        favIconUrl: getFaviconFallback(tab.url, tab.favIconUrl),
        savedAt: nowIso,
      };

      let nextCollections: TabCollection[];
      if (existing) {
        nextCollections = vault.collections.map((c) =>
          c.id === existing.id
            ? { ...c, updatedAt: nowIso, tabs: [newSaved, ...c.tabs] }
            : c
        );
      } else {
        nextCollections = [
          {
            id: createId('col'),
            spaceId: targetSpaceId,
            name: quickBucketName,
            createdAt: nowIso,
            updatedAt: nowIso,
            tabs: [newSaved],
          },
          ...vault.collections,
        ];
      }

      await persistVault({ ...vault, collections: nextCollections });
      showToast(`Saved "${tab.title.slice(0, 36)}" to Quick Saved Tabs.`);
    },
    [activeSpaceId, vault, persistVault, showToast]
  );

  const handleCloseDuplicates = useCallback(async () => {
    if (!license.isPro) {
      setProOpen(true);
      showToast('1-Click Duplicate Cleaner is a Pro Lifetime feature ($15).', 'info');
      return;
    }
    if (duplicateTabs.length === 0) {
      showToast('No duplicate tabs found — your browser is clean!', 'info');
      return;
    }
    const closed = await closeLiveTabs(duplicateTabs.map((t) => t.id));
    await refreshLiveTabs();
    showToast(`Closed ${closed} duplicate tab${closed > 1 ? 's' : ''}!`);
  }, [license.isPro, duplicateTabs, refreshLiveTabs, showToast]);

  const handleRestoreCollection = useCallback(
    async (col: TabCollection, inNewWindow = false) => {
      const opened = await openTabCollection(col.tabs, inNewWindow);
      await refreshLiveTabs();
      showToast(
        `Opened ${opened} tab${opened > 1 ? 's' : ''} from "${col.name}"${
          inNewWindow ? ' in a new window' : ''
        }.`
      );
    },
    [refreshLiveTabs, showToast]
  );

  const handleCreateSpace = async () => {
    const clean = newSpaceName.trim();
    if (!clean) return;
    if (!license.isPro && vault.spaces.length >= FREE_MAX_SPACES) {
      setCreatingSpace(false);
      setProOpen(true);
      showToast(`Free plan includes ${FREE_MAX_SPACES} Spaces. Upgrade once ($15) for unlimited Spaces.`, 'info');
      return;
    }
    const idx = vault.spaces.length;
    const nextSpace: WorkspaceSpace = {
      id: createId('space'),
      name: clean,
      icon: SPACE_EMOJIS[idx % SPACE_EMOJIS.length],
      color: SPACE_COLORS[idx % SPACE_COLORS.length],
      createdAt: new Date().toISOString(),
    };
    await persistVault({ ...vault, spaces: [...vault.spaces, nextSpace] });
    setActiveSpaceId(nextSpace.id);
    setNewSpaceName('');
    setCreatingSpace(false);
    showToast(`Created Space "${clean}".`);
  };

  const handleDeleteSpace = async (spaceId: string) => {
    if (vault.spaces.length <= 1) {
      showToast('At least one Space is required.', 'error');
      return;
    }
    const fallbackSpace = vault.spaces.find((s) => s.id !== spaceId)!;
    const nextSpaces = vault.spaces.filter((s) => s.id !== spaceId);
    const nextCollections = vault.collections.map((c) =>
      c.spaceId === spaceId ? { ...c, spaceId: fallbackSpace.id } : c
    );
    await persistVault({ spaces: nextSpaces, collections: nextCollections });
    if (activeSpaceId === spaceId) setActiveSpaceId('all');
    showToast(`Removed Space. Collections moved to "${fallbackSpace.name}".`, 'info');
  };

  const handleImport = (rawInput: string, targetSpaceId: string) => {
    const { nextVault, summary } = parseAndMergeImport(
      rawInput,
      vault,
      targetSpaceId,
      license.isPro ? null : FREE_MAX_SPACES
    );
    persistVault(nextVault);
    const labelMap = {
      toby: 'Toby JSON',
      onetab: 'OneTab',
      'chrome-bookmarks': 'Bookmarks HTML',
      'tabvault-json': 'TabVault Backup',
    };
    showToast(
      `Imported ${summary.tabsAdded} tabs (${summary.collectionsAdded} collections) from ${labelMap[summary.source]}!`
    );
  };

  const handleTakeManualSnapshot = async (label: string) => {
    const snap = await triggerManualSnapshot(label, liveTabs);
    if (!snap) {
      showToast('No open tabs to snapshot.', 'info');
      return;
    }
    if (isExtensionEnv()) {
      // Service Worker already persisted the snapshot to chrome.storage.local
      const latest = await loadSnapshots();
      setSnapshots(latest);
    } else {
      const next = [snap, ...snapshots.filter((s) => s.id !== snap.id)].slice(0, 20);
      setSnapshots(next);
      await saveSnapshots(next);
    }
    showToast(`Captured snapshot with ${snap.tabCount} tabs.`);
  };

  const handleSaveSnapshotAsCollection = async (snap: SessionSnapshot) => {
    const targetSpaceId =
      activeSpaceId !== 'all' ? activeSpaceId : vault.spaces[0]?.id || 'space_default';
    const nowIso = new Date().toISOString();
    const newCol: TabCollection = {
      id: createId('col'),
      spaceId: targetSpaceId,
      name: snap.label,
      description: `Promoted from session snapshot (${new Date(snap.createdAt).toLocaleString()})`,
      createdAt: nowIso,
      updatedAt: nowIso,
      tabs: snap.tabs.map((t) => ({ ...t, id: createId('tab') })),
    };
    await persistVault({ ...vault, collections: [newCol, ...vault.collections] });
    showToast(`Saved snapshot "${snap.label}" as a permanent collection!`);
  };

  const handleDeleteSnapshot = async (snapId: string) => {
    const next = snapshots.filter((s) => s.id !== snapId);
    setSnapshots(next);
    await saveSnapshots(next);
    showToast('Snapshot removed.', 'info');
  };

  const handleExport = (format: 'json' | 'markdown' | 'html' | 'onetab') => {
    if (format === 'json') exportVaultToJson(vault);
    if (format === 'markdown') exportVaultToMarkdown(vault);
    if (format === 'html') exportVaultToBookmarksHtml(vault);
    if (format === 'onetab') exportVaultToOneTabText(vault);
    showToast(`Exported vault as ${format.toUpperCase()}.`);
  };

  const handleOpenSidePanel = async () => {
    const opened = await openSidePanelView();
    if (!opened) {
      setViewMode('sidepanel');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#09090b] text-xs text-zinc-500">
        Loading TabVault...
      </div>
    );
  }

  // Popup Mode (Option A: Non-invasive toolbar popup)
  if (viewMode === 'popup') {
    return (
      <div className="min-h-screen bg-[#09090b]">
        {!isExtensionEnv() && (
          <div className="flex items-center justify-center gap-2 border-b border-zinc-800 bg-zinc-950 px-3 py-1.5 text-[11px] text-zinc-400">
            <span>Web Preview Mode:</span>
            <button
              onClick={() => setViewMode('dashboard')}
              className="rounded bg-emerald-500/20 px-2 py-0.5 font-semibold text-emerald-300"
            >
              Switch to Full Workbench
            </button>
            <button
              onClick={() => setViewMode('sidepanel')}
              className="rounded bg-zinc-800 px-2 py-0.5 text-zinc-300"
            >
              Side Panel
            </button>
          </div>
        )}
        <QuickPopup
          spaces={vault.spaces}
          collections={vault.collections}
          liveTabs={liveTabs}
          duplicateCount={duplicateTabs.length}
          license={license}
          ignorePinned={settings.ignorePinnedOnSave}
          onSaveWindow={handleSaveWindow}
          onCloseDuplicates={handleCloseDuplicates}
          onRestoreCollection={handleRestoreCollection}
          onOpenDashboard={() => {
            if (isExtensionEnv()) {
              openWorkbenchDashboard();
            } else {
              setViewMode('dashboard');
            }
          }}
          onOpenSidePanel={handleOpenSidePanel}
          onOpenImport={() => {
            if (isExtensionEnv()) {
              openWorkbenchDashboard('import');
            } else {
              setViewMode('dashboard');
              setImportOpen(true);
            }
          }}
          onOpenSnapshots={() => {
            if (isExtensionEnv()) {
              openWorkbenchDashboard('snapshots');
            } else {
              setViewMode('dashboard');
              setSnapshotsOpen(true);
            }
          }}
          onOpenPro={() => setProOpen(true)}
        />
        <ProModal
          open={proOpen}
          license={license}
          onClose={() => setProOpen(false)}
          onLicenseChange={(next, msg) => {
            setLicense(next);
            showToast(msg);
          }}
        />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </div>
    );
  }

  const isSidePanel = viewMode === 'sidepanel';

  return (
    <div
      className={`flex min-h-screen bg-[#09090b] text-zinc-100 ${
        isSidePanel ? 'mx-auto max-w-[440px] flex-col border-x border-zinc-800/80' : ''
      }`}
    >
      {/* Left Sidebar (Full Dashboard Mode) */}
      {!isSidePanel && (
        <aside className="hidden w-64 shrink-0 flex-col border-r border-zinc-800/80 bg-[#0b0b0f] lg:flex">
          {/* Brand */}
          <div className="flex items-center justify-between border-b border-zinc-800/80 px-4 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-500 text-zinc-950 shadow-lg shadow-emerald-500/20">
                <Layers className="h-4 w-4 stroke-[2.5]" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold tracking-tight">TabVault</span>
                  {license.isPro && (
                    <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300 ring-1 ring-emerald-500/30">
                      PRO
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-zinc-500">Local Tab Workspace</p>
              </div>
            </div>
          </div>

          {/* Spaces Nav */}
          <div className="flex-1 overflow-y-auto p-3">
            <div className="mb-1.5 flex items-center justify-between px-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Spaces ({vault.spaces.length}
                {!license.isPro ? `/${FREE_MAX_SPACES}` : ''})
              </span>
              <button
                onClick={() => setCreatingSpace((v) => !v)}
                className="rounded p-0.5 text-zinc-400 hover:bg-zinc-800 hover:text-emerald-300"
                title="New Space"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {creatingSpace && (
              <div className="mb-2 flex items-center gap-1.5 px-1">
                <input
                  autoFocus
                  type="text"
                  value={newSpaceName}
                  onChange={(e) => setNewSpaceName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateSpace();
                    if (e.key === 'Escape') setCreatingSpace(false);
                  }}
                  placeholder="Space name..."
                  className="w-full rounded-lg border border-emerald-500/50 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:outline-none"
                />
                <button
                  onClick={handleCreateSpace}
                  className="rounded-lg bg-emerald-500 px-2 py-1.5 text-xs font-semibold text-zinc-950"
                >
                  Add
                </button>
              </div>
            )}

            <nav className="space-y-1">
              <button
                onClick={() => setActiveSpaceId('all')}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                  activeSpaceId === 'all'
                    ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/25'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
                }`}
              >
                <span className="flex items-center gap-2">
                  <LayoutGrid className="h-3.5 w-3.5" />
                  All Spaces
                </span>
                <span className="text-[11px] opacity-70">{totalSavedTabs}</span>
              </button>

              {vault.spaces.map((sp) => {
                const count = vault.collections
                  .filter((c) => c.spaceId === sp.id)
                  .reduce((sum, c) => sum + c.tabs.length, 0);
                const selected = activeSpaceId === sp.id;
                return (
                  <div
                    key={sp.id}
                    className={`group flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition ${
                      selected
                        ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/25'
                        : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
                    }`}
                  >
                    <button
                      onClick={() => setActiveSpaceId(sp.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <span>{sp.icon}</span>
                      <span className="truncate">{sp.name}</span>
                    </button>
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] opacity-65">{count}</span>
                      {vault.spaces.length > 1 && (
                        <button
                          onClick={() => handleDeleteSpace(sp.id)}
                          title="Remove Space"
                          className="hidden rounded p-0.5 text-zinc-500 hover:text-rose-400 group-hover:inline-flex"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </nav>

            {/* Quick Tools */}
            <div className="mt-6 space-y-1.5 border-t border-zinc-800/80 pt-4">
              <div className="px-2 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Tools
              </div>
              <button
                onClick={() => setImportOpen(true)}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-900 hover:text-emerald-300"
              >
                <Upload className="h-3.5 w-3.5 text-emerald-400" />
                Import Toby / OneTab
              </button>
              <button
                onClick={() => setSnapshotsOpen(true)}
                className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-900 hover:text-cyan-300"
              >
                <span className="flex items-center gap-2">
                  <History className="h-3.5 w-3.5 text-cyan-400" />
                  Crash Snapshots
                </span>
                <span className="rounded-full bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">
                  {snapshots.length}
                </span>
              </button>
              <button
                onClick={() => setSettingsOpen(true)}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-zinc-900"
              >
                <Settings className="h-3.5 w-3.5 text-zinc-400" />
                Settings &amp; Export
              </button>
            </div>
          </div>

          {/* Upgrade Card */}
          <div className="border-t border-zinc-800/80 p-3">
            {license.isPro ? (
              <button
                onClick={() => setProOpen(true)}
                className="flex w-full items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-left"
              >
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <Crown className="h-3.5 w-3.5" /> Pro Lifetime Active
                  </div>
                  <div className="text-[10px] text-emerald-200/70">
                    Unlimited Spaces &amp; Snapshots
                  </div>
                </div>
              </button>
            ) : (
              <button
                onClick={() => setProOpen(true)}
                className="w-full rounded-xl border border-amber-500/30 bg-gradient-to-br from-amber-500/15 to-emerald-500/10 p-3 text-left transition hover:border-amber-400/50"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <Sparkles className="h-3.5 w-3.5" /> TabVault Pro · $15 Once
                </div>
                <p className="mt-1 text-[11px] leading-snug text-zinc-400">
                  Unlimited Spaces, 20-point Crash Recovery &amp; Dedupe. Zero subscriptions.
                </p>
              </button>
            )}
          </div>
        </aside>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 bg-[#09090b]/90 px-4 py-3 backdrop-blur-md">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            {isSidePanel && (
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-cyan-500 text-zinc-950">
                <Layers className="h-3.5 w-3.5 stroke-[2.5]" />
              </div>
            )}
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter saved tabs or press Ctrl+K..."
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900/80 py-1.5 pl-8 pr-14 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:outline-none"
              />
              <button
                onClick={() => setCmdOpen(true)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400 hover:text-zinc-200"
              >
                ⌘K
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Web preview mode switcher */}
            {!isExtensionEnv() && (
              <div className="hidden items-center rounded-lg border border-zinc-800 bg-zinc-900 p-0.5 sm:flex">
                <button
                  onClick={() => setViewMode('dashboard')}
                  title="Workbench View"
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
                    viewMode === 'dashboard'
                      ? 'bg-zinc-800 text-emerald-300'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Monitor className="h-3 w-3" /> Workbench
                </button>
                <button
                  onClick={() => setViewMode('sidepanel')}
                  title="Side Panel View"
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium ${
                    viewMode === 'sidepanel'
                      ? 'bg-zinc-800 text-emerald-300'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <PanelRight className="h-3 w-3" /> Side Panel
                </button>
                <button
                  onClick={() => setViewMode('popup')}
                  title="Toolbar Popup View"
                  className="rounded-md px-2 py-1 text-[11px] font-medium text-zinc-400 hover:text-zinc-200"
                >
                  Popup
                </button>
              </div>
            )}

            {isSidePanel && (
              <button
                onClick={() =>
                  isExtensionEnv() ? openWorkbenchDashboard() : setViewMode('dashboard')
                }
                className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-300 hover:border-zinc-700"
              >
                Full View
              </button>
            )}

            <button
              onClick={() => setImportOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-emerald-500/40 hover:text-emerald-300"
            >
              <Upload className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Import</span>
            </button>

            <button
              onClick={() => setSnapshotsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-cyan-500/40 hover:text-cyan-300"
            >
              <History className="h-3.5 w-3.5 text-cyan-400" />
              <span className="hidden sm:inline">Snapshots</span>
            </button>

            <button
              onClick={() => setSettingsOpen(true)}
              className="rounded-xl border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:text-zinc-100"
              title="Settings & Export"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Mobile / SidePanel Space Pills */}
        <div
          className={`flex items-center gap-1.5 overflow-x-auto border-b border-zinc-800/60 px-4 py-2 ${
            isSidePanel ? '' : 'lg:hidden'
          }`}
        >
            <button
              onClick={() => setActiveSpaceId('all')}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                activeSpaceId === 'all'
                  ? 'bg-emerald-500 text-zinc-950'
                  : 'bg-zinc-900 text-zinc-400'
              }`}
            >
              All ({totalSavedTabs})
            </button>
            {vault.spaces.map((sp) => (
              <button
                key={sp.id}
                onClick={() => setActiveSpaceId(sp.id)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                  activeSpaceId === sp.id
                    ? 'bg-emerald-500 text-zinc-950'
                    : 'bg-zinc-900 text-zinc-400'
                }`}
              >
                {sp.icon} {sp.name}
              </button>
            ))}
          </div>

        {/* Scrollable Workspace */}
        <main className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {/* Live Open Tabs Action Panel */}
          <section className="rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-950/30 via-zinc-900/80 to-zinc-900/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
                  <h2 className="text-sm font-semibold text-zinc-100">
                    Open Tabs in Current Window ({liveTabs.length})
                  </h2>
                  {duplicateTabs.length > 0 && (
                    <button
                      onClick={handleCloseDuplicates}
                      className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300 ring-1 ring-amber-500/30 hover:bg-amber-500/25"
                    >
                      <CopyCheck className="h-3 w-3" />
                      Clean {duplicateTabs.length} duplicate
                      {duplicateTabs.length > 1 ? 's' : ''}
                    </button>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Save everything into a collection and suspend open tabs to reclaim browser RAM instantly.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={quickColName}
                  onChange={(e) => setQuickColName(e.target.value)}
                  placeholder="Collection name (optional)"
                  className="w-44 rounded-lg border border-zinc-800 bg-zinc-950/90 px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:outline-none"
                />
                <button
                  onClick={() =>
                    handleSaveWindow({
                      spaceId: activeSpaceId,
                      collectionName: quickColName.trim(),
                      closeTabs: true,
                    })
                  }
                  disabled={liveTabs.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-40"
                >
                  <Archive className="h-3.5 w-3.5" />
                  Save &amp; Close All
                </button>
                <button
                  onClick={() =>
                    handleSaveWindow({
                      spaceId: activeSpaceId,
                      collectionName: quickColName.trim(),
                      closeTabs: false,
                    })
                  }
                  disabled={liveTabs.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-100 transition hover:bg-zinc-700 disabled:opacity-40"
                >
                  <FolderDown className="h-3.5 w-3.5 text-emerald-400" />
                  Save &amp; Keep
                </button>
                <button
                  onClick={() => setShowLiveStrip((v) => !v)}
                  className="rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-400 hover:text-zinc-200"
                >
                  {showLiveStrip ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {showLiveStrip && (
              <div className="mt-3">
                {liveTabs.length === 0 ? (
                  <div className="flex items-center justify-between rounded-xl border border-dashed border-zinc-800 px-3.5 py-3 text-xs text-zinc-500">
                    <span>All open tabs cleared! Your RAM says thank you.</span>
                    {!isExtensionEnv() && (
                      <button
                        onClick={() => {
                          resetMockLiveTabsIfEmpty();
                          refreshLiveTabs();
                        }}
                        className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300"
                      >
                        <RefreshCw className="h-3 w-3" /> Reload Demo Tabs
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {liveTabs.map((tab) => (
                      <div
                        key={tab.id}
                        className={`group inline-flex max-w-[240px] items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                          tab.active
                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-100'
                            : 'border-zinc-800 bg-zinc-950/80 text-zinc-300 hover:border-zinc-700'
                        }`}
                      >
                        <button
                          onClick={async () => {
                            await focusLiveTab(tab);
                            await refreshLiveTabs();
                          }}
                          className="flex min-w-0 items-center gap-1.5 text-left"
                          title={`Jump to ${tab.url}`}
                        >
                          <Favicon url={tab.url} favIconUrl={tab.favIconUrl} size="sm" />
                          <span className="truncate">{tab.title}</span>
                        </button>
                        {tab.pinned && (
                          <span className="rounded bg-zinc-800 px-1 text-[9px] text-zinc-400">
                            PIN
                          </span>
                        )}
                        <button
                          onClick={() => handleSaveSingleLiveTab(tab)}
                          title="Save this tab to vault"
                          className="rounded p-0.5 text-zinc-500 opacity-0 transition hover:text-emerald-400 group-hover:opacity-100"
                        >
                          <FolderPlus className="h-3 w-3" />
                        </button>
                        <button
                          onClick={async () => {
                            await closeLiveTabs([tab.id]);
                            await refreshLiveTabs();
                          }}
                          title="Close tab"
                          className="rounded p-0.5 text-zinc-500 opacity-0 transition hover:text-rose-400 group-hover:opacity-100"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Collections Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-base font-bold text-zinc-100">
                {activeSpaceId === 'all'
                  ? 'All Saved Collections'
                  : vault.spaces.find((s) => s.id === activeSpaceId)?.name || 'Collections'}
              </h1>
              <p className="text-xs text-zinc-500">
                {filteredCollections.length} collection
                {filteredCollections.length === 1 ? '' : 's'} · {totalSavedTabs} total saved tabs
              </p>
            </div>
            <button
              onClick={async () => {
                const nowIso = new Date().toISOString();
                const targetSpaceId =
                  activeSpaceId !== 'all'
                    ? activeSpaceId
                    : vault.spaces[0]?.id || 'space_default';
                const blank: TabCollection = {
                  id: createId('col'),
                  spaceId: targetSpaceId,
                  name: 'New Collection',
                  createdAt: nowIso,
                  updatedAt: nowIso,
                  tabs: [],
                };
                await persistVault({
                  ...vault,
                  collections: [blank, ...vault.collections],
                });
                showToast('Created empty collection. Click + to add links.');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-emerald-500/40"
            >
              <Plus className="h-3.5 w-3.5 text-emerald-400" />
              New Collection
            </button>
          </div>

          {/* Collections List */}
          {filteredCollections.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 px-6 py-14 text-center">
              <Layers className="mx-auto h-9 w-9 text-zinc-600" />
              <h3 className="mt-3 text-sm font-semibold text-zinc-200">
                {searchQuery ? 'No matching tabs found' : 'This space is clean and ready'}
              </h3>
              <p className="mx-auto mt-1 max-w-md text-xs text-zinc-500">
                {searchQuery
                  ? `Try a different keyword or press Ctrl+K to search across all Spaces.`
                  : 'Save your open tabs above with one click, or migrate your existing collections from Toby, OneTab, or Chrome Bookmarks in seconds.'}
              </p>
              {!searchQuery && (
                <div className="mt-4 flex items-center justify-center gap-2">
                  <button
                    onClick={() => setImportOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Import from Toby / OneTab
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredCollections.map((col) => (
                <CollectionCard
                  key={col.id}
                  collection={col}
                  spaces={vault.spaces}
                  compact={isSidePanel}
                  onRestoreCollection={handleRestoreCollection}
                  onOpenTab={(tab) => openSavedTab(tab.url, false)}
                  onDeleteTab={async (colId, tabId) => {
                    const nextCols = vault.collections.map((c) =>
                      c.id === colId
                        ? { ...c, tabs: c.tabs.filter((t) => t.id !== tabId) }
                        : c
                    );
                    await persistVault({ ...vault, collections: nextCols });
                  }}
                  onDeleteCollection={async (colId) => {
                    const nextCols = vault.collections.filter((c) => c.id !== colId);
                    await persistVault({ ...vault, collections: nextCols });
                    showToast('Collection deleted.', 'info');
                  }}
                  onRenameCollection={async (colId, nextName) => {
                    const nextCols = vault.collections.map((c) =>
                      c.id === colId
                        ? { ...c, name: nextName, updatedAt: new Date().toISOString() }
                        : c
                    );
                    await persistVault({ ...vault, collections: nextCols });
                  }}
                  onMoveCollectionSpace={async (colId, nextSpaceId) => {
                    const nextCols = vault.collections.map((c) =>
                      c.id === colId ? { ...c, spaceId: nextSpaceId } : c
                    );
                    await persistVault({ ...vault, collections: nextCols });
                    showToast('Collection moved.');
                  }}
                  onToggleCollapse={async (colId) => {
                    const nextCols = vault.collections.map((c) =>
                      c.id === colId ? { ...c, collapsed: !c.collapsed } : c
                    );
                    await persistVault({ ...vault, collections: nextCols });
                  }}
                  onAddManualUrl={async (colId, title, url) => {
                    const nextCols = vault.collections.map((c) =>
                      c.id === colId
                        ? {
                            ...c,
                            updatedAt: new Date().toISOString(),
                            tabs: [
                              {
                                id: createId('tab'),
                                title,
                                url,
                                favIconUrl: getFaviconFallback(url),
                                savedAt: new Date().toISOString(),
                              },
                              ...c.tabs,
                            ],
                          }
                        : c
                    );
                    await persistVault({ ...vault, collections: nextCols });
                    showToast('Link added to collection.');
                  }}
                  onCopyUrl={async (url) => {
                    try {
                      await navigator.clipboard.writeText(url);
                      showToast('Link copied to clipboard.');
                    } catch {
                      showToast('Could not copy link.', 'error');
                    }
                  }}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      <CommandPalette
        open={cmdOpen}
        liveTabs={allOpenTabs}
        collections={vault.collections}
        onClose={() => setCmdOpen(false)}
        onFocusLiveTab={async (tab) => {
          await focusLiveTab(tab);
          await refreshLiveTabs();
          showToast(`Jumped to "${tab.title.slice(0, 32)}".`);
        }}
        onOpenSavedTab={(tab) => openSavedTab(tab.url, false)}
      />

      <ImportModal
        open={importOpen}
        spaces={vault.spaces}
        activeSpaceId={activeSpaceId}
        onClose={() => setImportOpen(false)}
        onImport={handleImport}
      />

      <SnapshotsModal
        open={snapshotsOpen}
        snapshots={snapshots}
        license={license}
        onClose={() => setSnapshotsOpen(false)}
        onTakeManualSnapshot={handleTakeManualSnapshot}
        onRestoreSnapshot={async (snap, inNewWindow) => {
          const opened = await openTabCollection(snap.tabs, inNewWindow);
          await refreshLiveTabs();
          showToast(`Restored ${opened} tabs from "${snap.label}"!`);
        }}
        onSaveSnapshotAsCollection={handleSaveSnapshotAsCollection}
        onDeleteSnapshot={handleDeleteSnapshot}
        onOpenPro={() => {
          setSnapshotsOpen(false);
          setProOpen(true);
        }}
      />

      <SettingsModal
        open={settingsOpen}
        settings={settings}
        license={license}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={async (next) => {
          setSettings(next);
          await saveSettings(next);
          showToast('Settings saved.');
        }}
        onExport={handleExport}
        onOpenPro={() => {
          setSettingsOpen(false);
          setProOpen(true);
        }}
      />

      <ProModal
        open={proOpen}
        license={license}
        onClose={() => setProOpen(false)}
        onLicenseChange={(next, msg) => {
          setLicense(next);
          showToast(msg);
        }}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
