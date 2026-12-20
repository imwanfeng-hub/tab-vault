import { useEffect, useRef, useState } from 'react';
import {
  FileCode2,
  FileJson,
  FileText,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type { WorkspaceSpace } from '../types/vault';

interface ImportModalProps {
  open: boolean;
  spaces: WorkspaceSpace[];
  activeSpaceId: string;
  onClose: () => void;
  onImport: (rawInput: string, targetSpaceId: string) => void;
}

const SAMPLE_TOBY_JSON = JSON.stringify(
  {
    version: 3,
    lists: [
      {
        title: 'Migrated from Toby — Frontend Stack',
        cards: [
          { title: 'Vite — Next Generation Frontend Tooling', url: 'https://vite.dev' },
          { title: 'React Documentation', url: 'https://react.dev' },
          { title: 'Tailwind CSS', url: 'https://tailwindcss.com' },
        ],
      },
      {
        title: 'Migrated from Toby — Indie Launch',
        cards: [
          { title: 'Product Hunt', url: 'https://www.producthunt.com' },
          { title: 'Hacker News', url: 'https://news.ycombinator.com' },
        ],
      },
    ],
  },
  null,
  2
);

const SAMPLE_ONETAB_TEXT = `https://developer.mozilla.org | MDN Web Docs
https://github.com | GitHub
https://stackoverflow.com | Stack Overflow

https://obsidian.md | Obsidian — Sharpen your thinking
https://www.notion.so | Notion — Connected workspace`;

export function ImportModal({
  open,
  spaces,
  activeSpaceId,
  onClose,
  onImport,
}: ImportModalProps) {
  const [rawText, setRawText] = useState('');
  const [targetSpaceId, setTargetSpaceId] = useState(
    activeSpaceId === 'all' ? spaces[0]?.id || '' : activeSpaceId
  );
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    const preferred =
      activeSpaceId !== 'all' && spaces.some((s) => s.id === activeSpaceId)
        ? activeSpaceId
        : spaces[0]?.id || '';
    setTargetSpaceId(preferred);
    setError('');
  }, [open, activeSpaceId, spaces]);

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const text = await file.text();
      setRawText(text);
    } catch {
      setError('Failed to read selected file.');
    }
  };

  const handleSubmit = () => {
    setError('');
    try {
      onImport(rawText, targetSpaceId || spaces[0]?.id || '');
      setRawText('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-zinc-800 bg-[#0d0d10] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Upload className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-zinc-100">
                1-Click Migration &amp; Import
              </h2>
              <p className="text-xs text-zinc-400">
                Escape subscription lock-in — auto-detects Toby, OneTab, Chrome Bookmarks &amp; TabVault JSON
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
        <div className="space-y-4 p-5">
          {/* Supported Formats Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                <FileJson className="h-3.5 w-3.5" /> Toby JSON
              </div>
              <p className="mt-1 text-[11px] text-zinc-500">
                Toby → Account → Export JSON
              </p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                <FileText className="h-3.5 w-3.5" /> OneTab Text
              </div>
              <p className="mt-1 text-[11px] text-zinc-500">
                OneTab → Export / Import URLs
              </p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
                <FileCode2 className="h-3.5 w-3.5" /> Bookmarks HTML
              </div>
              <p className="mt-1 text-[11px] text-zinc-500">
                Chrome / Edge / Firefox export
              </p>
            </div>
          </div>

          {/* Target Space & File Upload Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-zinc-400">
                Import into Space:
              </label>
              <select
                value={targetSpaceId}
                onChange={(e) => setTargetSpaceId(e.target.value)}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
              >
                {spaces.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.icon} {sp.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept=".json,.txt,.html,.htm,.md"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-100 transition hover:bg-zinc-700"
              >
                <Upload className="h-3.5 w-3.5 text-emerald-400" />
                Choose File (.json / .txt / .html)
              </button>
            </div>
          </div>

          {/* Paste Area */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs text-zinc-400">
                Or paste exported content directly:
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRawText(SAMPLE_TOBY_JSON);
                    setError('');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400 hover:text-emerald-300"
                >
                  <Sparkles className="h-3 w-3" /> Try Toby Sample
                </button>
                <span className="text-zinc-700">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setRawText(SAMPLE_ONETAB_TEXT);
                    setError('');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-cyan-400 hover:text-cyan-300"
                >
                  <Sparkles className="h-3 w-3" /> Try OneTab Sample
                </button>
              </div>
            </div>
            <textarea
              rows={8}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setError('');
              }}
              placeholder='Paste Toby JSON ({ "lists": [...] }), OneTab URLs (https://... | Title), Chrome bookmarks.html, or TabVault backup JSON...'
              className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-zinc-200 placeholder:text-zinc-600 focus:border-emerald-500/60 focus:outline-none"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-zinc-800 bg-zinc-950/70 px-5 py-3.5">
          <span className="text-[11px] text-zinc-500">
            100% free &amp; parsed locally in your browser — nothing leaves your device.
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-200"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={!rawText.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Upload className="h-3.5 w-3.5" />
              Import Into Vault
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
