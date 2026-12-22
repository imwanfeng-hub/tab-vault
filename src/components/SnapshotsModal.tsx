import { useState } from 'react';
import {
  Camera,
  Clock,
  Crown,
  FolderPlus,
  History,
  Lock,
  Play,
  Trash2,
  X,
} from 'lucide-react';
import { FREE_MAX_VISIBLE_SNAPSHOTS } from '../lib/storage';
import { useI18n } from '../lib/i18n';
import type { LicenseState, SessionSnapshot } from '../types/vault';
import { Favicon } from './Favicon';

interface SnapshotsModalProps {
  open: boolean;
  snapshots: SessionSnapshot[];
  license: LicenseState;
  onClose: () => void;
  onTakeManualSnapshot: (label: string) => Promise<void>;
  onRestoreSnapshot: (snapshot: SessionSnapshot, inNewWindow: boolean) => Promise<void>;
  onSaveSnapshotAsCollection: (snapshot: SessionSnapshot) => void;
  onDeleteSnapshot: (snapshotId: string) => void;
  onOpenPro: () => void;
}

export function SnapshotsModal({
  open,
  snapshots,
  license,
  onClose,
  onTakeManualSnapshot,
  onRestoreSnapshot,
  onSaveSnapshotAsCollection,
  onDeleteSnapshot,
  onOpenPro,
}: SnapshotsModalProps) {
  const { t, locale } = useI18n();
  const [label, setLabel] = useState('');
  const [capturing, setCapturing] = useState(false);

  if (!open) return null;

  const handleCapture = async () => {
    setCapturing(true);
    try {
      await onTakeManualSnapshot(label);
      setLabel('');
    } finally {
      setCapturing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-[#0d0d10] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
              <History className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-zinc-100">
                {t('snapshotsModalTitle')}
              </h2>
              <p className="text-xs text-zinc-400">
                {t('snapshotsModalSubtitle')}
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

        {/* Manual Snapshot Bar */}
        <div className="flex items-center gap-2 border-b border-zinc-800/80 bg-zinc-900/50 px-5 py-3">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder={t('snapshotLabelPlaceholder')}
            className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-cyan-500/60 focus:outline-none"
          />
          <button
            disabled={capturing}
            onClick={handleCapture}
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-cyan-400 disabled:opacity-50"
          >
            <Camera className="h-3.5 w-3.5" />
            {capturing ? t('snapshotSavingBtn') : t('snapshotTakeNowBtn')}
          </button>
        </div>

        {/* List */}
        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          {snapshots.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-800 py-10 text-center text-xs text-zinc-500">
              {t('snapshotsEmpty')}
            </div>
          ) : (
            snapshots.map((snap, index) => {
              const locked = !license.isPro && index >= FREE_MAX_VISIBLE_SNAPSHOTS;
              return (
                <div
                  key={snap.id}
                  className={`relative rounded-xl border p-3.5 transition ${
                    locked
                      ? 'border-zinc-800/60 bg-zinc-900/30'
                      : 'border-zinc-800 bg-zinc-900/70 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-zinc-100">
                          {snap.label}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            snap.trigger === 'manual'
                              ? 'bg-cyan-500/15 text-cyan-300'
                              : 'bg-zinc-800 text-zinc-400'
                          }`}
                        >
                          {snap.trigger === 'manual' ? t('snapshotManualBadge') : t('snapshotAutoBadge')}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-zinc-500">
                        <Clock className="h-3 w-3" />
                        <span>
                          {new Date(snap.createdAt).toLocaleString(
                            locale === 'zh' ? 'zh-CN' : 'en-US'
                          )}
                        </span>
                        <span>·</span>
                        <span>
                          {t(snap.windowCount > 1 ? 'snapshotMetaPlural' : 'snapshotMeta', {
                            tabs: snap.tabCount,
                            windows: snap.windowCount,
                          })}
                        </span>
                      </div>
                    </div>

                    {locked ? (
                      <button
                        onClick={onOpenPro}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 px-2.5 py-1.5 text-xs font-semibold text-amber-300 ring-1 ring-amber-500/30 hover:bg-amber-500/25"
                      >
                        <Lock className="h-3 w-3" /> {t('unlockHistoryPro')}
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onRestoreSnapshot(snap, true)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400"
                        >
                          <Play className="h-3 w-3" /> {t('restoreWindowBtn')}
                        </button>
                        <button
                          onClick={() => onSaveSnapshotAsCollection(snap)}
                          title={t('saveAsCollectionTitle')}
                          className="rounded-lg border border-zinc-700 bg-zinc-800 p-1.5 text-zinc-300 transition hover:bg-zinc-700"
                        >
                          <FolderPlus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteSnapshot(snap.id)}
                          title={t('deleteSnapshotTitle')}
                          className="rounded-lg border border-zinc-800 p-1.5 text-zinc-500 transition hover:border-rose-500/40 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Preview pills */}
                  <div
                    className={`mt-3 flex flex-wrap gap-1.5 ${
                      locked ? 'pointer-events-none select-none opacity-35 blur-[2px]' : ''
                    }`}
                  >
                    {snap.tabs.slice(0, 6).map((tab) => (
                      <span
                        key={tab.id}
                        className="inline-flex max-w-[190px] items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-950/90 px-2 py-1 text-[11px] text-zinc-300"
                      >
                        <Favicon url={tab.url} favIconUrl={tab.favIconUrl} size="sm" />
                        <span className="truncate">{tab.title}</span>
                      </span>
                    ))}
                    {snap.tabs.length > 6 && (
                      <span className="inline-flex items-center rounded-md bg-zinc-800/80 px-2 py-1 text-[11px] text-zinc-400">
                        {t('moreTabsPill', { count: snap.tabs.length - 6 })}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        {!license.isPro && (
          <div className="flex items-center justify-between gap-3 border-t border-zinc-800 bg-zinc-950/80 px-5 py-3">
            <span className="text-xs text-zinc-400">
              {t('snapshotsFreeFooter', { limit: FREE_MAX_VISIBLE_SNAPSHOTS })}
            </span>
            <button
              onClick={onOpenPro}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-amber-300"
            >
              <Crown className="h-3.5 w-3.5" /> {t('goProLifetime')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
