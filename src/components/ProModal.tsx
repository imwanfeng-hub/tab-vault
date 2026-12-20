import { useState } from 'react';
import {
  Check,
  Crown,
  ExternalLink,
  KeyRound,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  activateProLicense,
  CREEM_CONFIG,
  deactivateProLicense,
  DEMO_PRO_LICENSE_KEY,
  IS_DEMO_KEY_ENABLED,
  maskLicenseKey,
} from '../lib/license';
import type { LicenseState } from '../types/vault';

interface ProModalProps {
  open: boolean;
  license: LicenseState;
  onClose: () => void;
  onLicenseChange: (next: LicenseState, message: string) => void;
}

const PRO_PERKS = [
  'Unlimited Spaces & Collections (no 3-Space cap)',
  'Full 20-point Crash-Recovery Time Machine snapshots',
  '1-Click Duplicate Tab Cleaner across open windows',
  'Export to Markdown (Obsidian/Notion), Bookmarks HTML & OneTab',
  '100% Local-First · Pay once, use forever — zero monthly subscription',
];

export function ProModal({
  open,
  license,
  onClose,
  onLicenseChange,
}: ProModalProps) {
  const [keyInput, setKeyInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  if (!open) return null;

  const handleActivate = async (customKey?: string) => {
    const k = customKey ?? keyInput;
    setLoading(true);
    setFeedback(null);
    try {
      const res = await activateProLicense(k);
      setFeedback({ ok: res.ok, text: res.message });
      if (res.ok && res.licenseState) {
        onLicenseChange(res.licenseState, res.message);
        setKeyInput('');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDeactivate = async () => {
    if (deactivating) return;
    setDeactivating(true);
    setFeedback(null);
    try {
      const res = await deactivateProLicense(license);
      setFeedback({ ok: true, text: res.message });
      onLicenseChange(res.licenseState, res.message);
    } finally {
      setDeactivating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-800 bg-[#0d0d10] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Banner */}
        <div className="relative border-b border-zinc-800 bg-gradient-to-br from-emerald-950/70 via-zinc-900 to-cyan-950/60 px-6 py-5">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Pro modal"
            className="absolute right-4 top-4 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800/80 hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
            <Crown className="h-3.5 w-3.5" />
            Anti-Subscription Lifetime License
          </div>

          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="text-3xl font-extrabold tracking-tight text-white">
              ${CREEM_CONFIG.priceUsd}
            </span>
            <span className="text-sm font-medium text-emerald-300">
              one-time payment
            </span>
            <span className="text-xs text-zinc-500 line-through">
              $72+/yr elsewhere
            </span>
          </div>
          <p className="mt-1 text-xs text-zinc-400">
            Escape Toby &amp; Workona recurring fees. Unlock everything locally forever.
          </p>
        </div>

        {/* Body */}
        <div className="space-y-4 p-6">
          <ul className="space-y-2.5">
            {PRO_PERKS.map((perk) => (
              <li key={perk} className="flex items-start gap-2.5 text-xs text-zinc-200">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
                  <Check className="h-3 w-3 stroke-[3]" />
                </span>
                <span>{perk}</span>
              </li>
            ))}
          </ul>

          {license.isPro ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                  <ShieldCheck className="h-4 w-4" />
                  TabVault Pro Lifetime Active
                </div>
                <button
                  type="button"
                  disabled={deactivating}
                  onClick={handleDeactivate}
                  className="text-[11px] font-medium text-zinc-400 underline hover:text-zinc-200 disabled:opacity-50"
                >
                  {deactivating ? 'Releasing...' : 'Deactivate / Reset'}
                </button>
              </div>
              <p className="mt-1 font-mono text-[11px] text-emerald-200/80">
                Key: {maskLicenseKey(license.licenseKey)} ({license.provider})
              </p>
            </div>
          ) : (
            <>
              <a
                href={CREEM_CONFIG.checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-bold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400"
              >
                <Sparkles className="h-4 w-4" />
                Get Lifetime License (${CREEM_CONFIG.priceUsd}) via Creem
                <ExternalLink className="h-3.5 w-3.5" />
              </a>

              <div className="border-t border-zinc-800/80 pt-4">
                <label className="mb-1.5 flex items-center justify-between text-xs font-medium text-zinc-300">
                  <span className="inline-flex items-center gap-1.5">
                    <KeyRound className="h-3.5 w-3.5 text-emerald-400" />
                    Already have a License Key?
                  </span>
                  {IS_DEMO_KEY_ENABLED && (
                    <button
                      type="button"
                      onClick={() => setKeyInput(DEMO_PRO_LICENSE_KEY)}
                      className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300 hover:bg-emerald-500/20"
                    >
                      Test Key: {DEMO_PRO_LICENSE_KEY}
                    </button>
                  )}
                </label>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={keyInput}
                    onChange={(e) => setKeyInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleActivate();
                    }}
                    placeholder={
                      IS_DEMO_KEY_ENABLED
                        ? `Enter license key (e.g. ${DEMO_PRO_LICENSE_KEY})`
                        : 'Paste your Creem license key'
                    }
                    className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-emerald-500/60 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={loading || !keyInput.trim()}
                    onClick={() => handleActivate()}
                    className="rounded-lg bg-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-100 transition hover:bg-zinc-700 disabled:opacity-40"
                  >
                    {loading ? 'Checking...' : 'Activate'}
                  </button>
                </div>
              </div>
            </>
          )}

          {feedback && (
            <div
              className={`rounded-lg border px-3 py-2 text-xs ${
                feedback.ok
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
              }`}
            >
              {feedback.text}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
