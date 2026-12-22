import { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, ExternalLink, Search, X } from 'lucide-react';
import type { LiveTab, SavedTab, TabCollection } from '../types/vault';
import { getDomain } from '../lib/storage';
import { useI18n } from '../lib/i18n';
import { Favicon } from './Favicon';

interface CommandPaletteProps {
  open: boolean;
  liveTabs: LiveTab[];
  collections: TabCollection[];
  onClose: () => void;
  onFocusLiveTab: (tab: LiveTab) => void;
  onOpenSavedTab: (tab: SavedTab) => void;
}

type SearchResult =
  | { kind: 'live'; tab: LiveTab }
  | { kind: 'saved'; tab: SavedTab; collectionName: string };

export function CommandPalette({
  open,
  liveTabs,
  collections,
  onClose,
  onFocusLiveTab,
  onOpenSavedTab,
}: CommandPaletteProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResult[] = [];

    for (const tab of liveTabs) {
      if (
        !q ||
        tab.title.toLowerCase().includes(q) ||
        tab.url.toLowerCase().includes(q)
      ) {
        list.push({ kind: 'live', tab });
      }
    }

    for (const col of collections) {
      for (const tab of col.tabs) {
        if (
          !q ||
          tab.title.toLowerCase().includes(q) ||
          tab.url.toLowerCase().includes(q) ||
          col.name.toLowerCase().includes(q)
        ) {
          list.push({ kind: 'saved', tab, collectionName: col.name });
        }
      }
    }

    return list.slice(0, 30);
  }, [query, liveTabs, collections]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  if (!open) return null;

  const activate = (item: SearchResult) => {
    if (item.kind === 'live') {
      onFocusLiveTab(item.tab);
    } else {
      onOpenSavedTab(item.tab);
    }
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((prev) => (results.length ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((prev) =>
        results.length ? (prev - 1 + results.length) % results.length : 0
      );
    } else if (e.key === 'Enter' && results[selectedIdx]) {
      e.preventDefault();
      activate(results[selectedIdx]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-[12vh] backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-700/80 bg-[#0e0e12] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 border-b border-zinc-800 px-4 py-3.5">
          <Search className="h-4 w-4 text-emerald-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('cmdPlaceholder')}
            className="flex-1 bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            onClick={onClose}
            className="rounded-md p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-500">
              {t('cmdEmpty', { query })}
            </div>
          ) : (
            results.map((item, idx) => {
              const active = idx === selectedIdx;
              const tab = item.tab;
              return (
                <button
                  key={`${item.kind}-${tab.id}-${idx}`}
                  onMouseEnter={() => setSelectedIdx(idx)}
                  onClick={() => activate(item)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition ${
                    active ? 'bg-emerald-500/15 text-white' : 'text-zinc-300 hover:bg-zinc-900'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Favicon url={tab.url} favIconUrl={tab.favIconUrl} size="sm" />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium">{tab.title}</div>
                      <div className="truncate text-[11px] text-zinc-500">
                        {getDomain(tab.url)}
                        {item.kind === 'saved' ? ` · ${item.collectionName}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        item.kind === 'live'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-zinc-800 text-zinc-400'
                      }`}
                    >
                      {item.kind === 'live' ? t('cmdBadgeOpen') : t('cmdBadgeSaved')}
                    </span>
                    {active &&
                      (item.kind === 'live' ? (
                        <CornerDownLeft className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <ExternalLink className="h-3.5 w-3.5 text-zinc-400" />
                      ))}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-zinc-800/80 bg-zinc-950/80 px-4 py-2 text-[11px] text-zinc-500">
          <span>{t('cmdFooterHint')}</span>
          <span>{t('cmdResultsCount', { count: results.length })}</span>
        </div>
      </div>
    </div>
  );
}
