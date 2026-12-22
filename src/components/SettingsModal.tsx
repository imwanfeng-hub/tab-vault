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
import { useI18n } from '../lib/i18n';
import type { LanguagePref, LicenseState, VaultSettings } from '../types/vault';

type BooleanSettingKey =
  | 'ignorePinnedOnSave'
  | 'dedupeOnSave'
  | 'autoSnapshotEnabled'
  | 'showBadgeCount';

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
  const { t } = useI18n();

  if (!open) return null;

  const toggle = (key: BooleanSettingKey) => {
    onUpdateSettings({
      ...settings,
      [key]: !settings[key],
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-800 bg-[#0d0d10] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-800 text-zinc-200">
              <Settings className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-zinc-100">
                {t('settingsModalTitle')}
              </h2>
              <p className="text-xs text-zinc-400">
                {t('settingsModalSubtitle')}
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
              {t('behaviorSafetyHeader')}
            </h3>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 py-2.5">
              <div>
                <div className="text-xs font-medium text-zinc-200">
                  {t('languageSettingTitle')}
                </div>
                <div className="text-[11px] text-zinc-500">
                  {t('languageSettingDesc')}
                </div>
              </div>
              <select
                value={settings.language ?? 'auto'}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    language: e.target.value as LanguagePref,
                  })
                }
                className="shrink-0 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-200 focus:border-emerald-500/60 focus:outline-none"
              >
                <option value="auto">{t('languageAuto')}</option>
                <option value="zh">{t('languageZh')}</option>
                <option value="en">{t('languageEn')}</option>
              </select>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/50 px-3.5 py-2.5">
              <div>
                <div className="text-xs font-medium text-zinc-200">
                  {t('ignorePinnedTitle')}
                </div>
                <div className="text-[11px] text-zinc-500">
                  {t('ignorePinnedDesc')}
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
                  {t('dedupeOnSaveTitle')}
                </div>
                <div className="text-[11px] text-zinc-500">
                  {t('dedupeOnSaveDesc')}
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
                  {t('showBadgeTitle')}
                </div>
                <div className="text-[11px] text-zinc-500">
                  {t('showBadgeDesc')}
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
                  {t('autoSnapshotTitle')}
                </div>
                <div className="text-[11px] text-zinc-500">
                  {t('autoSnapshotDesc', { min: settings.snapshotIntervalMin })}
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
                  <option value={10}>{t('minutesUnit', { min: 10 })}</option>
                  <option value={15}>{t('minutesUnit', { min: 15 })}</option>
                  <option value={30}>{t('minutesUnit', { min: 30 })}</option>
                  <option value={60}>{t('minutesUnit', { min: 60 })}</option>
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
                {t('exportHeader')}
              </h3>
              {!license.isPro && (
                <button
                  onClick={onOpenPro}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:text-amber-200"
                >
                  <Crown className="h-3 w-3" /> {t('unlockAllFormats')}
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
                    {t('exportJsonTitle')}
                  </div>
                  <div className="text-[10px] text-zinc-500">
                    {t('exportJsonDesc')}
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
                      {t('exportMdTitle')}
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      {t('exportMdDesc')}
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
                      {t('exportHtmlTitle')}
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      {t('exportHtmlDesc')}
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
                      {t('exportOneTabTitle')}
                    </div>
                    <div className="text-[10px] text-zinc-500">
                      {t('exportOneTabDesc')}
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
          <span>{t('settingsFooterVersion')}</span>
          <button
            onClick={onClose}
            className="rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
          >
            {t('done')}
          </button>
        </div>
      </div>
    </div>
  );
}
