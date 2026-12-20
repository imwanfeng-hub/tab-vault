import type { LicenseState } from '../types/vault';
import { DEFAULT_LICENSE_STATE, loadLicenseState, saveLicenseState } from './storage';

/**
 * Built-in Demo Pro Activation Key for local dev / review only.
 * Automatically disabled in production builds once VITE_LICENSE_PROXY_URL is configured.
 */
export const DEMO_PRO_LICENSE_KEY = 'DEMO-PRO-2026';

const REVALIDATE_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

const DEFAULT_LICENSE_PROXY_URL =
  'https://tab-vault-license-proxy.x-vault-license-proxy.workers.dev';

const rawProxyUrl = (
  import.meta.env.VITE_LICENSE_PROXY_URL || DEFAULT_LICENSE_PROXY_URL
)
  .trim()
  .replace(/\/+$/, '');
const allowDemoEnv = (import.meta.env.VITE_ALLOW_DEMO_KEY || '').trim().toLowerCase();

/**
 * Allow DEMO-PRO-2026 only in:
 * - Explicit opt-in (VITE_ALLOW_DEMO_KEY=true), OR
 * - Local dev mode (unless explicitly disabled), OR
 * - Preview builds without a live license proxy configured yet.
 */
export const IS_DEMO_KEY_ENABLED: boolean =
  allowDemoEnv === 'true'
    ? true
    : allowDemoEnv === 'false'
      ? false
      : import.meta.env.DEV || !rawProxyUrl;

/**
 * Creem Merchant-of-Record Checkout & Cloudflare Worker License Proxy Configuration.
 *
 * Production flow (zero secret keys in extension bundle — aligned with X-Vault):
 *   1. User purchases TabVault Pro ($15 one-time) via Creem hosted checkout URL.
 *   2. Creem emails a License Key automatically.
 *   3. Extension calls Cloudflare Worker proxy (`workers/license-proxy`), which attaches
 *      the server-side `CREEM_API_KEY` secret and forwards to Creem's Licenses API:
 *        - POST /api/license/activate   -> Creem /v1/licenses/activate
 *        - POST /api/license/validate   -> Creem /v1/licenses/validate
 *        - POST /api/license/deactivate -> Creem /v1/licenses/deactivate
 */
export const CREEM_CONFIG = {
  productName: 'TabVault Pro (Lifetime)',
  priceUsd: 15,
  checkoutUrl:
    (import.meta.env.VITE_CREEM_CHECKOUT_URL || '').trim() ||
    'https://www.creem.io/product/prod_2bxIf5ES1UoIIHBcfGbQll',
  proxyBaseUrl: rawProxyUrl,
  hasLiveProxy: Boolean(rawProxyUrl),
} as const;

interface ProxyLicenseResponse {
  ok: boolean;
  status?: string;
  key?: string;
  instance_id?: string | null;
  activation?: number | null;
  activation_limit?: number | null;
  expires_at?: string | null;
  message?: string;
}

export interface LicenseActivationResult {
  ok: boolean;
  message: string;
  licenseState?: LicenseState;
}

export interface LicenseRevalidationResult {
  changed: boolean;
  revoked: boolean;
  licenseState: LicenseState;
}

export interface LicenseDeactivationResult {
  licenseState: LicenseState;
  remoteReleased: boolean;
  message: string;
}

function buildInstanceName(): string {
  if (typeof navigator === 'undefined') return 'TabVault Browser Extension';
  const ua = navigator.userAgent || '';
  const browser = ua.includes('Edg/')
    ? 'Edge'
    : ua.includes('Chrome/')
      ? 'Chrome'
      : 'Browser';
  const os = ua.includes('Windows')
    ? 'Windows'
    : ua.includes('Mac OS X')
      ? 'macOS'
      : ua.includes('Linux')
        ? 'Linux'
        : 'Desktop';
  return `TabVault (${browser} · ${os})`;
}

export function maskLicenseKey(key: string | null | undefined): string {
  if (!key) return '';
  if (key.length <= 10) return key;
  return `${key.slice(0, 5)}••••${key.slice(-4)}`;
}

/**
 * Activates a Pro license key via Cloudflare Worker -> Creem /v1/licenses/activate.
 */
export async function activateProLicense(
  rawKey: string
): Promise<LicenseActivationResult> {
  const trimmed = rawKey.trim();

  if (!trimmed) {
    return {
      ok: false,
      message: IS_DEMO_KEY_ENABLED
        ? `Please enter a license key (use ${DEMO_PRO_LICENSE_KEY} for instant preview).`
        : 'Please paste the license key from your Creem purchase email.',
    };
  }

  // 1. Optional Demo Key (disabled automatically in live production builds)
  if (IS_DEMO_KEY_ENABLED && trimmed.toUpperCase() === DEMO_PRO_LICENSE_KEY) {
    const now = new Date().toISOString();
    const activated: LicenseState = {
      isPro: true,
      licenseKey: DEMO_PRO_LICENSE_KEY,
      instanceId: 'demo-local-instance',
      activatedAt: now,
      lastValidatedAt: now,
      planName: 'Pro Lifetime',
      provider: 'demo-key',
    };
    await saveLicenseState(activated);
    return {
      ok: true,
      message: `TabVault Pro Lifetime unlocked via ${DEMO_PRO_LICENSE_KEY}!`,
      licenseState: activated,
    };
  }

  // 2. Production Cloudflare Worker -> Creem License Activation flow
  if (CREEM_CONFIG.proxyBaseUrl) {
    try {
      const res = await fetch(`${CREEM_CONFIG.proxyBaseUrl}/api/license/activate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          key: trimmed,
          instance_name: buildInstanceName(),
        }),
      });

      const data = (await res.json().catch(() => null)) as ProxyLicenseResponse | null;

      if (!res.ok || !data?.ok) {
        return {
          ok: false,
          message:
            data?.message ||
            `License activation failed (HTTP ${res.status}). Double-check your key or contact support.`,
        };
      }

      if (data.status === 'active') {
        const now = new Date().toISOString();
        const activated: LicenseState = {
          isPro: true,
          licenseKey: data.key || trimmed,
          instanceId: data.instance_id ?? null,
          activatedAt: now,
          lastValidatedAt: now,
          planName: 'Pro Lifetime',
          provider: 'creem',
        };
        await saveLicenseState(activated);
        return {
          ok: true,
          message: data.message || 'Creem Pro Lifetime license verified and activated!',
          licenseState: activated,
        };
      }

      return {
        ok: false,
        message:
          data.message ||
          `License key status is "${data.status || 'inactive'}". Please contact support.`,
      };
    } catch (err) {
      return {
        ok: false,
        message: `Could not reach license server (${
          err instanceof Error ? err.message : 'network error'
        }). Please check your internet connection and try again.`,
      };
    }
  }

  return {
    ok: false,
    message: IS_DEMO_KEY_ENABLED
      ? `Invalid license key. Live license server is not configured yet — use ${DEMO_PRO_LICENSE_KEY} for preview.`
      : 'License verification server is not configured in this build. Please update TabVault or contact support.',
  };
}

/**
 * Silently revalidates a Creem license at most once every 7 days.
 * Fail-open on network errors or 5xx so offline/traveling paid users are never locked out.
 */
export async function revalidateProLicense(
  current: LicenseState
): Promise<LicenseRevalidationResult> {
  if (
    !current.isPro ||
    current.provider !== 'creem' ||
    !current.licenseKey ||
    !current.instanceId ||
    !CREEM_CONFIG.proxyBaseUrl
  ) {
    return { changed: false, revoked: false, licenseState: current };
  }

  const lastChecked = current.lastValidatedAt ? Date.parse(current.lastValidatedAt) : 0;
  if (lastChecked && Date.now() - lastChecked < REVALIDATE_INTERVAL_MS) {
    return { changed: false, revoked: false, licenseState: current };
  }

  try {
    const res = await fetch(`${CREEM_CONFIG.proxyBaseUrl}/api/license/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        key: current.licenseKey,
        instance_id: current.instanceId,
      }),
    });

    // Fail-open on transient server/network issues
    if (res.status >= 500) {
      return { changed: false, revoked: false, licenseState: current };
    }

    const data = (await res.json().catch(() => null)) as ProxyLicenseResponse | null;

    if (res.ok && data?.ok && data.status === 'active') {
      const refreshed: LicenseState = {
        ...current,
        lastValidatedAt: new Date().toISOString(),
      };
      await saveLicenseState(refreshed);
      return { changed: true, revoked: false, licenseState: refreshed };
    }

    const revokedStatuses = new Set(['expired', 'disabled', 'inactive', 'invalid']);
    if (
      res.status === 403 ||
      res.status === 404 ||
      (data?.status && revokedStatuses.has(data.status))
    ) {
      await saveLicenseState(DEFAULT_LICENSE_STATE);
      return { changed: true, revoked: true, licenseState: DEFAULT_LICENSE_STATE };
    }

    return { changed: false, revoked: false, licenseState: current };
  } catch {
    // Offline or timeout: keep user's Pro access intact
    return { changed: false, revoked: false, licenseState: current };
  }
}

/**
 * Deactivates the current device license.
 * If activated via Creem, releases the device seat remotely before clearing local state.
 */
export async function deactivateProLicense(
  currentState?: LicenseState
): Promise<LicenseDeactivationResult> {
  const activeState = currentState ?? (await loadLicenseState());
  let remoteReleased = false;

  if (
    activeState.provider === 'creem' &&
    activeState.licenseKey &&
    activeState.instanceId &&
    CREEM_CONFIG.proxyBaseUrl
  ) {
    try {
      const res = await fetch(`${CREEM_CONFIG.proxyBaseUrl}/api/license/deactivate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: activeState.licenseKey,
          instance_id: activeState.instanceId,
        }),
      });
      const data = (await res.json().catch(() => null)) as ProxyLicenseResponse | null;
      remoteReleased = Boolean(res.ok && data?.ok);
    } catch {
      remoteReleased = false;
    }
  }

  await saveLicenseState(DEFAULT_LICENSE_STATE);
  return {
    licenseState: DEFAULT_LICENSE_STATE,
    remoteReleased,
    message: remoteReleased
      ? 'License deactivated and device seat released.'
      : 'Local license cleared on this browser.',
  };
}
