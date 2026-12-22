import { useEffect, useRef, useState } from 'react';
import {
  AppWindow,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  ExternalLink,
  FolderInput,
  Pencil,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { getDomain } from '../lib/storage';
import { useI18n } from '../lib/i18n';
import type { SavedTab, TabCollection, WorkspaceSpace } from '../types/vault';
import { Favicon } from './Favicon';

interface CollectionCardProps {
  collection: TabCollection;
  spaces: WorkspaceSpace[];
  compact?: boolean;
  onRestoreCollection: (col: TabCollection, inNewWindow: boolean) => void;
  onOpenTab: (tab: SavedTab) => void;
  onDeleteTab: (collectionId: string, tabId: string) => void;
  onDeleteCollection: (collectionId: string) => void;
  onRenameCollection: (collectionId: string, nextName: string) => void;
  onMoveCollectionSpace: (collectionId: string, spaceId: string) => void;
  onToggleCollapse: (collectionId: string) => void;
  onAddManualUrl: (collectionId: string, title: string, url: string) => void;
  onCopyUrl: (url: string) => void;
}

export function CollectionCard({
  collection,
  spaces,
  compact = false,
  onRestoreCollection,
  onOpenTab,
  onDeleteTab,
  onDeleteCollection,
  onRenameCollection,
  onMoveCollectionSpace,
  onToggleCollapse,
  onAddManualUrl,
  onCopyUrl,
}: CollectionCardProps) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(collection.name);
  const [addingLink, setAddingLink] = useState(false);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkError, setLinkError] = useState('');
  const [showMoveMenu, setShowMoveMenu] = useState(false);
  const moveMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showMoveMenu) return;
    const onPointerDown = (e: MouseEvent) => {
      if (moveMenuRef.current && !moveMenuRef.current.contains(e.target as Node)) {
        setShowMoveMenu(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowMoveMenu(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [showMoveMenu]);

  const space = spaces.find((s) => s.id === collection.spaceId);

  const commitRename = () => {
    const clean = draftName.trim();
    if (clean && clean !== collection.name) {
      onRenameCollection(collection.id, clean);
    } else {
      setDraftName(collection.name);
    }
    setEditing(false);
  };

  const commitAddLink = () => {
    let cleanUrl = linkUrl.trim();
    if (!cleanUrl) return;
    if (/^(javascript|data|vbscript):/i.test(cleanUrl)) {
      setLinkError(t('invalidUrlProtocol'));
      return;
    }
    if (!/^https?:\/\//i.test(cleanUrl)) {
      cleanUrl = `https://${cleanUrl}`;
    }
    try {
      const parsed = new URL(cleanUrl);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setLinkError(t('invalidUrlProtocol'));
        return;
      }
      cleanUrl = parsed.toString();
    } catch {
      setLinkError(t('invalidUrlFormat'));
      return;
    }
    setLinkError('');
    onAddManualUrl(collection.id, linkTitle.trim() || getDomain(cleanUrl), cleanUrl);
    setLinkTitle('');
    setLinkUrl('');
    setAddingLink(false);
  };

  return (
    <section className="rounded-2xl border border-zinc-800/90 bg-zinc-900/55 shadow-sm transition hover:border-zinc-700/90">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/70 px-4 py-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <button
            onClick={() => onToggleCollapse(collection.id)}
            className="rounded p-0.5 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
            aria-label={t('toggleCollapse')}
          >
            {collection.collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {editing ? (
            <div className="flex flex-1 items-center gap-1.5">
              <input
                autoFocus
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitRename();
                  if (e.key === 'Escape') {
                    setDraftName(collection.name);
                    setEditing(false);
                  }
                }}
                onBlur={commitRename}
                className="w-full max-w-xs rounded-md border border-emerald-500/60 bg-zinc-950 px-2 py-1 text-sm font-semibold text-zinc-100 focus:outline-none"
              />
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={commitRename}
                className="rounded bg-emerald-500/20 p-1 text-emerald-300"
              >
                <Check className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex min-w-0 items-center gap-2">
              <h3 className="truncate text-sm font-semibold text-zinc-100">
                {collection.name}
              </h3>
              <span className="shrink-0 rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-zinc-400">
                {collection.tabs.length}
              </span>
              {space && (
                <span className="hidden shrink-0 rounded-full border border-zinc-800 bg-zinc-950/70 px-2 py-0.5 text-[10px] text-zinc-400 sm:inline-flex">
                  {space.icon} {space.name}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => onRestoreCollection(collection, false)}
            title={t('openAllCurrentTitle')}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/25 transition hover:bg-emerald-500 hover:text-zinc-950"
          >
            <Play className="h-3 w-3" />
            {t('openAll')}
          </button>

          {!compact && (
            <button
              onClick={() => onRestoreCollection(collection, true)}
              title={t('openAllNewWindowTitle')}
              className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100"
            >
              <AppWindow className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            onClick={() => setAddingLink((v) => !v)}
            title={t('addLinkManualTitle')}
            className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>

          <button
            onClick={() => {
              setDraftName(collection.name);
              setEditing(true);
            }}
            title={t('renameCollectionTitle')}
            className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>

          <div className="relative" ref={moveMenuRef}>
            <button
              onClick={() => setShowMoveMenu((v) => !v)}
              title={t('moveToSpaceTitle')}
              className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 transition hover:border-zinc-700 hover:text-zinc-100"
            >
              <FolderInput className="h-3.5 w-3.5" />
            </button>
            {showMoveMenu && (
              <div className="absolute right-0 top-9 z-20 w-44 rounded-xl border border-zinc-800 bg-zinc-950 p-1.5 shadow-xl">
                <div className="px-2 py-1 text-[10px] font-semibold uppercase text-zinc-500">
                  {t('moveToSpaceMenuHeader')}
                </div>
                {spaces.map((sp) => (
                  <button
                    key={sp.id}
                    onClick={() => {
                      onMoveCollectionSpace(collection.id, sp.id);
                      setShowMoveMenu(false);
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition ${
                      sp.id === collection.spaceId
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'text-zinc-300 hover:bg-zinc-900'
                    }`}
                  >
                    <span>{sp.icon}</span>
                    <span className="truncate">{sp.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => onDeleteCollection(collection.id)}
            title={t('deleteCollectionTitle')}
            className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-500 transition hover:border-rose-500/40 hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Optional Add Link Row */}
      {addingLink && (
        <div className="border-b border-zinc-800/70 bg-zinc-950/60 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={linkUrl}
              onChange={(e) => {
                setLinkUrl(e.target.value);
                if (linkError) setLinkError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitAddLink();
              }}
              placeholder="https://example.com"
              className="min-w-[180px] flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/60 focus:outline-none"
            />
            <input
              type="text"
              value={linkTitle}
              onChange={(e) => setLinkTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitAddLink();
              }}
              placeholder={t('titleOptionalPlaceholder')}
              className="min-w-[140px] flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/60 focus:outline-none"
            />
            <button
              onClick={commitAddLink}
              className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
            >
              {t('add')}
            </button>
            <button
              onClick={() => {
                setAddingLink(false);
                setLinkError('');
              }}
              className="rounded-lg p-1.5 text-zinc-500 hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          {linkError && (
            <p className="mt-1.5 text-[11px] text-rose-400">{linkError}</p>
          )}
        </div>
      )}

      {/* Tabs Grid/List */}
      {!collection.collapsed && (
        <div
          className={`p-3 ${
            compact
              ? 'space-y-1.5'
              : 'grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3'
          }`}
        >
          {collection.tabs.map((tab) => (
            <div
              key={tab.id}
              className="group flex items-center justify-between gap-2 rounded-xl border border-zinc-800/70 bg-zinc-950/70 px-3 py-2 transition hover:border-emerald-500/35 hover:bg-zinc-900"
            >
              <button
                onClick={() => onOpenTab(tab)}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
              >
                <Favicon url={tab.url} favIconUrl={tab.favIconUrl} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-zinc-200 group-hover:text-emerald-300">
                    {tab.title}
                  </div>
                  <div className="truncate text-[10px] text-zinc-500">
                    {getDomain(tab.url)}
                  </div>
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                <button
                  onClick={() => onOpenTab(tab)}
                  title={t('openTabTitle')}
                  className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-emerald-300"
                >
                  <ExternalLink className="h-3 w-3" />
                </button>
                <button
                  onClick={() => onCopyUrl(tab.url)}
                  title={t('copyUrlTitle')}
                  className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                >
                  <Copy className="h-3 w-3" />
                </button>
                <button
                  onClick={() => onDeleteTab(collection.id, tab.id)}
                  title={t('removeFromCollectionTitle')}
                  className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-rose-400"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
