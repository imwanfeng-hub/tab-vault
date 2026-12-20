import {
  Crown,
  Download,
  FileCode2,
  FileJson,
  FileText,
  Lock,
  Settings,
  X,
} from 'lucide-react';
import type { LicenseState, VaultSettings } from '../types/vault';

interface SettingsModalProps {
  open: boolean;
  settings: VaultSettings;
  license: LicenseState;
  onClose: () => void;
  onUpdateSettings: (next: VaultSettings) => void;
  onExport: (format: 'json' | 'markdown' | 'html' | 'onetab') => void;
  onOpenPro: () => void;
}

export function SettingsModal({
  open,
  settings,
  license,
  onClose,
  onUpdateSettings,
  onExport,
  onOpenPro,
}: SettingsModalProps) {
  if (!open) return null;

  const toggle = (key: keyof VaultSettings) => {
    onUpdateSettings({
      ...settings,
      [key]: !settings[key],
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-800 bg-[#0d0d10] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-800 text-zinc-200">
              <Settings className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-zinc-100">
                Preferences &amp; Data Export
              </h2>
              <p className="text-xs text-zinc-400">
                Your data lives 100% locally in your browser — export anytime with zero lock-in
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-5 p-5">
          {/* Toggles */}
          <div className="space-y-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Behavior &amp; Safety
            </h3>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 py-2.5">
              <div>
                <div className="text-xs font-medium text-zinc-200">
                  Ignore pinned tabs when saving window
                </div>
                <div className="text-[11px] text-zinc-500">
                  Keep Gmail, Calendar, or Slack pinned open during &ldquo;Save &amp; Close&rdquo;
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.ignorePinnedOnSave}
                onChange={() => toggle('ignorePinnedOnSave')}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 py-2.5">
              <div>
                <div className="text-xs font-medium text-zinc-200">
                  Auto-deduplicate URLs on save
                </div>
                <div className="text-[11px] text-zinc-500">
                  Automatically collapse identical URLs into a single clean item
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.dedupeOnSave}
                onChange={() => toggle('dedupeOnSave')}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 py-2.5">
              <div>
                <div className="text-xs font-medium text-zinc-200">
                  Show open tab count badge on toolbar icon
                </div>
                <div className="text-[11px] text-zinc-500">
                  Displays live count of active tabs in your current window
                </div>
              </div>
              <input
                type="checkbox"
                checked={settings.showBadgeCount}
                onChange={() => toggle('showBadgeCount')}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>

            <div className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 py-2.5">
              <div>
                <div className="text-xs font-medium text-zinc-200">
                  Automatic crash-recovery snapshots
                </div>
                <div className="text-[11px] text-zinc-500">
                  Quietly backs up open windows in local storage every {settings.snapshotIntervalMin} minutes
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={settings.snapshotIntervalMin}
                  onChange={(e) =>
                    onUpdateSettings({
                      ...settings,
                      snapshotIntervalMin: Number(e.target.value),
                    })
                  }
                  className="rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-200"
                >
                  <option value={10}>10 min</option>
                  <option value={15}>15 min</option>
                  <option value={30}>30 min</option>
                  <option value={60}>60 min</option>
                </select>
                <input
                  type="checkbox"
                  checked={settings.autoSnapshotEnabled}
                  onChange={() => toggle('autoSnapshotEnabled')}
                  className="h-4 w-4 accent-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Export Section */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Export &amp; Local Backup
              </h3>
              {!license.isPro && (
                <button
                  onClick={onOpenPro}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:text-amber-200"
                >
                  <Crown className="h-3 w-3" /> Unlock all formats ($15)
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => onExport('json')}
                className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2.5 text-left transition hover:border-emerald-500/40"
              >
                <FileJson className="h-4 w-4 text-emerald-400" />
                <div>
                  <div className="text-xs font-semibold text-zinc-100">
                    TabVault JSON
                  </div>
                  <div className="text-[10px] text-zinc-500">
                    Full lossless backup (Free)
                  </div>
                </div>
              </button>

              <button
                onClick={() => (license.isPro ? onExport('markdown') : onOpenPro())}
                className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2.5 text-left transition hover:border-cyan-500/40"
              >
                <div className="flex items-center gap-2.5">
                  <FileText className="h-4 w-4 text-cyan-400" />
                  <div>
                    <div className="text-xs font-semibold text-zinc-100">
                      Markdown (.md)
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      Obsidian &amp; Notion ready
                    </div>
                  </div>
                </div>
                {!license.isPro && <Lock className="h-3.5 w-3.5 text-amber-400" />}
              </button>

              <button
                onClick={() => (license.isPro ? onExport('html') : onOpenPro())}
                className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2.5 text-left transition hover:border-indigo-500/40"
              >
                <div className="flex items-center gap-2.5">
                  <FileCode2 className="h-4 w-4 text-indigo-400" />
                  <div>
                    <div className="text-xs font-semibold text-zinc-100">
                      Bookmarks HTML
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      Chrome / Edge compatible
                    </div>
                  </div>
                </div>
                {!license.isPro && <Lock className="h-3.5 w-3.5 text-amber-400" />}
              </button>

              <button
                onClick={() => (license.isPro ? onExport('onetab') : onOpenPro())}
                className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2.5 text-left transition hover:border-amber-500/40"
              >
                <div className="flex items-center gap-2.5">
                  <Download className="h-4 w-4 text-amber-400" />
                  <div>
                    <div className="text-xs font-semibold text-zinc-100">
                      OneTab Text (.txt)
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      Universal URL | Title list
                    </div>
                  </div>
                </div>
                {!license.isPro && <Lock className="h-3.5 w-3.5 text-amber-400" />}
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-800 bg-zinc-950/70 px-5 py-3 text-[11px] text-zinc-500">
          <span>TabVault v1.0.0 · Local-First Vault Series</span>
          <button
            onClick={onClose}
            className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
