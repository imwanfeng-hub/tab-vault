import { useEffect, useState } from 'react';
import {
  Archive,
  CopyCheck,
  Crown,
  ExternalLink,
  FolderDown,
  History,
  Layers,
  LayoutGrid,
  PanelRightOpen,
  Play,
  Sparkles,
  Upload,
} from 'lucide-react';
import type {
  LicenseState,
  LiveTab,
  TabCollection,
  WorkspaceSpace,
} from '../types/vault';
import { Favicon } from './Favicon';

interface QuickPopupProps {
  spaces: WorkspaceSpace[];
  collections: TabCollection[];
  liveTabs: LiveTab[];
  duplicateCount: number;
  license: LicenseState;
  ignorePinned: boolean;
  onSaveWindow: (opts: {
    spaceId: string;
    collectionName: string;
    closeTabs: boolean;
  }) => Promise<void>;
  onCloseDuplicates: () => Promise<void>;
  onRestoreCollection: (collection: TabCollection, newWindow?: boolean) => Promise<void>;
  onOpenDashboard: () => void;
  onOpenSidePanel: () => void;
  onOpenImport: () => void;
  onOpenSnapshots: () => void;
  onOpenPro: () => void;
}

export function QuickPopup({
  spaces,
  collections,
  liveTabs,
  duplicateCount,
  license,
  ignorePinned,
  onSaveWindow,
  onCloseDuplicates,
  onRestoreCollection,
  onOpenDashboard,
  onOpenSidePanel,
  onOpenImport,
  onOpenSnapshots,
  onOpenPro,
}: QuickPopupProps) {
  const [selectedSpaceId, setSelectedSpaceId] = useState(spaces[0]?.id || '');
  const [collectionName, setCollectionName] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (spaces.length === 0) return;
    if (!selectedSpaceId || !spaces.some((s) => s.id === selectedSpaceId)) {
      setSelectedSpaceId(spaces[0].id);
    }
  }, [spaces, selectedSpaceId]);

  const saveableCount = liveTabs.filter((t) => !(ignorePinned && t.pinned)).length;
  const recentCollections = collections.slice(0, 3);

  const handleSave = async (closeTabs: boolean) => {
    if (saveableCount === 0 || saving) return;
    setSaving(true);
    try {
      await onSaveWindow({
        spaceId: selectedSpaceId || spaces[0]?.id || '',
        collectionName: collectionName.trim(),
        closeTabs,
      });
      setCollectionName('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[520px] w-[390px] max-w-full flex-col bg-[#09090b] text-zinc-100">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-zinc-800/80 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-cyan-500 text-zinc-950 shadow-lg shadow-emerald-500/20">
            <Layers className="h-4 w-4 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold tracking-tight">TabVault</span>
              {license.isPro ? (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
                  <Crown className="h-2.5 w-2.5" /> PRO
                </span>
              ) : (
                <button
                  onClick={onOpenPro}
                  className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300 ring-1 ring-amber-500/30 transition hover:bg-amber-500/25"
                >
                  <Sparkles className="h-2.5 w-2.5" /> $15 Pro
                </button>
              )}
            </div>
            <p className="text-[11px] text-zinc-500">
              100% Local · No New-Tab Hijack
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={onOpenSidePanel}
            title="Open Side Panel"
            className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100"
          >
            <PanelRightOpen className="h-4 w-4" />
          </button>
          <button
            onClick={onOpenDashboard}
            title="Open Full Workbench"
            className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-100 transition hover:bg-zinc-700"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-emerald-400" />
            Workbench
          </button>
        </div>
      </header>

      {/* Primary Quick Save Card */}
      <div className="space-y-3 p-4">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-200">
              Current Window
            </span>
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
              {saveableCount} saveable tab{saveableCount === 1 ? '' : 's'}
            </span>
          </div>

          <div className="space-y-2">
            <input
              type="text"
              value={collectionName}
              onChange={(e) => setCollectionName(e.target.value)}
              placeholder="Collection title (optional, auto-dated)"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-emerald-500/60 focus:outline-none"
            />
            <select
              value={selectedSpaceId}
              onChange={(e) => setSelectedSpaceId(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 focus:border-emerald-500/60 focus:outline-none"
            >
              {spaces.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.icon} {sp.name}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              disabled={saveableCount === 0 || saving}
              onClick={() => handleSave(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Archive className="h-3.5 w-3.5" />
              Save &amp; Close
            </button>
            <button
              disabled={saveableCount === 0 || saving}
              onClick={() => handleSave(false)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/80 px-3 py-2 text-xs font-medium text-zinc-100 transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FolderDown className="h-3.5 w-3.5 text-emerald-400" />
              Save &amp; Keep
            </button>
          </div>
        </div>

        {/* Duplicate Alert Banner */}
        {duplicateCount > 0 && (
          <button
            onClick={onCloseDuplicates}
            className="flex w-full items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-left transition hover:bg-amber-500/15"
          >
            <div className="flex items-center gap-2">
              <CopyCheck className="h-4 w-4 text-amber-400" />
              <span className="text-xs font-medium text-amber-200">
                {duplicateCount} duplicate tab{duplicateCount > 1 ? 's' : ''} detected
              </span>
            </div>
            <span className="rounded-md bg-amber-400/20 px-2 py-0.5 text-[11px] font-semibold text-amber-200">
              Clean {!license.isPro ? '(Pro)' : ''}
            </span>
          </button>
        )}

        {/* Recent Collections */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Recent Collections
            </span>
            <button
              onClick={onOpenDashboard}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 hover:text-emerald-300"
            >
              View all ({collections.length})
              <ExternalLink className="h-3 w-3" />
            </button>
          </div>

          {recentCollections.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-800 px-3 py-5 text-center text-xs text-zinc-500">
              No saved collections yet. Save your open tabs or import from Toby / OneTab below.
            </div>
          ) : (
            <div className="space-y-1.5">
              {recentCollections.map((col) => (
                <div
                  key={col.id}
                  className="group flex items-center justify-between rounded-lg border border-zinc-800/80 bg-zinc-900/50 px-3 py-2 transition hover:border-zinc-700"
                >
                  <div className="min-w-0 flex-1 pr-2">
                    <div className="truncate text-xs font-medium text-zinc-200">
                      {col.name}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <div className="flex -space-x-1">
                        {col.tabs.slice(0, 4).map((t) => (
                          <Favicon
                            key={t.id}
                            url={t.url}
                            favIconUrl={t.favIconUrl}
                            size="sm"
                          />
                        ))}
                      </div>
                      <span className="text-[11px] text-zinc-500">
                        {col.tabs.length} tabs
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => onRestoreCollection(col, false)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md bg-zinc-800 px-2 py-1 text-[11px] font-medium text-zinc-200 transition hover:bg-emerald-500 hover:text-zinc-950"
                  >
                    <Play className="h-3 w-3" />
                    Open
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer Utilities */}
      <footer className="mt-auto grid grid-cols-2 gap-2 border-t border-zinc-800/80 bg-zinc-950/60 px-4 py-2.5">
        <button
          onClick={onOpenImport}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
        >
          <Upload className="h-3.5 w-3.5" />
          Import Toby / OneTab
        </button>
        <button
          onClick={onOpenSnapshots}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-cyan-500/40 hover:text-cyan-300"
        >
          <History className="h-3.5 w-3.5" />
          Crash Snapshots
        </button>
      </footer>
    </div>
  );
}
