import type { LicenseState } from '../types/vault';
import { DEFAULT_LICENSE_STATE, saveLicenseState } from './storage';

/**
 * Built-in Demo Pro Activation Key for MVP evaluation & store reviewers.
 */
export const DEMO_PRO_LICENSE_KEY = 'DEMO-PRO-2026';

/**
 * Creem Merchant-of-Record Checkout & License API Configuration.
 * One-time lifetime license ($15) — no recurring subscription trap.
 */
export const CREEM_CONFIG = {
  productName: 'TabVault Pro (Lifetime)',
  priceUsd: 15,
  checkoutUrl:
    import.meta.env.VITE_CREEM_CHECKOUT_URL ||
    'https://www.creem.io/checkout/prod_tab_vault_lifetime_demo',
  validateEndpoint:
    import.meta.env.VITE_CREEM_VALIDATE_ENDPOINT ||
    'https://api.creem.io/v1/licenses/validate',
  apiKey: import.meta.env.VITE_CREEM_API_KEY || '',
} as const;

interface CreemValidationResponse {
  id: string;
  status: 'active' | 'inactive' | 'expired' | 'disabled';
  key: string;
}

export interface LicenseActivationResult {
  ok: boolean;
  message: string;
  licenseState?: LicenseState;
}

export async function activateProLicense(
  rawKey: string
): Promise<LicenseActivationResult> {
  const normalized = rawKey.trim().toUpperCase();

  if (!normalized) {
    return {
      ok: false,
      message: `Please enter a license key (use ${DEMO_PRO_LICENSE_KEY} for instant preview).`,
    };
  }

  // 1. Instant local demo verification
  if (normalized === DEMO_PRO_LICENSE_KEY) {
    const activated: LicenseState = {
      isPro: true,
      licenseKey: normalized,
      activatedAt: new Date().toISOString(),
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

  // 2. Production Creem License Validation API flow
  if (CREEM_CONFIG.apiKey || import.meta.env.VITE_CREEM_VALIDATE_ENDPOINT) {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (CREEM_CONFIG.apiKey) {
        headers['x-api-key'] = CREEM_CONFIG.apiKey;
      }

      const res = await fetch(CREEM_CONFIG.validateEndpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          key: normalized,
          instance_name: 'TabVault Browser Extension',
        }),
      });

      if (!res.ok) {
        return {
          ok: false,
          message: `License validation rejected (HTTP ${res.status}). Check your key or try ${DEMO_PRO_LICENSE_KEY}.`,
        };
      }

      const data = (await res.json()) as CreemValidationResponse;
      if (data.status === 'active') {
        const activated: LicenseState = {
          isPro: true,
          licenseKey: data.key || normalized,
          activatedAt: new Date().toISOString(),
          planName: 'Pro Lifetime',
          provider: 'creem',
        };
        await saveLicenseState(activated);
        return {
          ok: true,
          message: 'Creem Pro Lifetime license verified and activated!',
          licenseState: activated,
        };
      }

      return {
        ok: false,
        message: `License key status is "${data.status}". Please contact support.`,
      };
    } catch (err) {
      return {
        ok: false,
        message: `Could not reach validation server (${
          err instanceof Error ? err.message : 'network error'
        }). Use ${DEMO_PRO_LICENSE_KEY} for local preview.`,
      };
    }
  }

  return {
    ok: false,
    message: `Invalid license key. For local preview, enter ${DEMO_PRO_LICENSE_KEY} to unlock all Pro features.`,
  };
}

export async function deactivateProLicense(): Promise<LicenseState> {
  await saveLicenseState(DEFAULT_LICENSE_STATE);
  return DEFAULT_LICENSE_STATE;
}
