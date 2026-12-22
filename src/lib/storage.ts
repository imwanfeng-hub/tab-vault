import { INITIAL_MOCK_SNAPSHOTS, INITIAL_MOCK_VAULT } from '../data/mockVault';
import type {
  LicenseState,
  SessionSnapshot,
  VaultData,
  VaultSettings,
} from '../types/vault';

export const VAULT_KEY = 'tabvault_data_v1';
export const SNAPSHOTS_KEY = 'tabvault_snapshots_v1';
export const SETTINGS_KEY = 'tabvault_settings_v1';
export const LICENSE_KEY = 'tabvault_license_v1';

export const FREE_MAX_SPACES = 3;
export const FREE_MAX_VISIBLE_SNAPSHOTS = 2;

export const DEFAULT_SETTINGS: VaultSettings = {
  autoSnapshotEnabled: true,
  snapshotIntervalMin: 15,
  showBadgeCount: true,
  ignorePinnedOnSave: true,
  dedupeOnSave: true,
  themeAccent: 'emerald',
  language: 'auto',
};

export const DEFAULT_LICENSE_STATE: LicenseState = {
  isPro: false,
  licenseKey: null,
  instanceId: null,
  activatedAt: null,
  lastValidatedAt: null,
  planName: 'Free',
  provider: 'none',
};

export function isExtensionEnv(): boolean {
  return (
    typeof chrome !== 'undefined' &&
    Boolean(chrome.runtime?.id) &&
    Boolean(chrome.storage?.local)
  );
}

async function readKey<T>(key: string): Promise<T | null> {
  if (isExtensionEnv()) {
    try {
      const res = await chrome.storage.local.get(key);
      return (res[key] as T) ?? null;
    } catch {
      return null;
    }
  }
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

async function writeKey<T>(key: string, value: T): Promise<void> {
  if (isExtensionEnv()) {
    await chrome.storage.local.set({ [key]: value });
    return;
  }
  localStorage.setItem(key, JSON.stringify(value));
}

export async function loadVaultData(): Promise<VaultData> {
  const stored = await readKey<VaultData>(VAULT_KEY);
  if (stored && Array.isArray(stored.spaces) && Array.isArray(stored.collections)) {
    if (stored.spaces.length === 0) {
      return {
        spaces: [
          {
            id: 'space_default',
            name: 'General',
            icon: '📁',
            color: 'emerald',
            createdAt: new Date().toISOString(),
          },
        ],
        collections: stored.collections,
      };
    }
    return stored;
  }

  // First-run seed: rich demo data in web preview, clean starter workspace in real extension
  const seed: VaultData = isExtensionEnv()
    ? {
        spaces: [
          {
            id: 'space_work',
            name: 'Work',
            icon: '🚀',
            color: 'emerald',
            createdAt: new Date().toISOString(),
          },
          {
            id: 'space_research',
            name: 'Research',
            icon: '🧠',
            color: 'cyan',
            createdAt: new Date().toISOString(),
          },
          {
            id: 'space_reading',
            name: 'Read Later',
            icon: '📚',
            color: 'amber',
            createdAt: new Date().toISOString(),
          },
        ],
        collections: [],
      }
    : INITIAL_MOCK_VAULT;

  await writeKey(VAULT_KEY, seed);
  return seed;
}

export async function saveVaultData(data: VaultData): Promise<void> {
  await writeKey(VAULT_KEY, data);
}

export async function loadSnapshots(): Promise<SessionSnapshot[]> {
  const stored = await readKey<SessionSnapshot[]>(SNAPSHOTS_KEY);
  if (Array.isArray(stored)) {
    return stored;
  }
  if (!isExtensionEnv()) {
    await writeKey(SNAPSHOTS_KEY, INITIAL_MOCK_SNAPSHOTS);
    return INITIAL_MOCK_SNAPSHOTS;
  }
  return [];
}

export async function saveSnapshots(snapshots: SessionSnapshot[]): Promise<void> {
  await writeKey(SNAPSHOTS_KEY, snapshots.slice(0, 20));
}

export async function loadSettings(): Promise<VaultSettings> {
  const stored = await readKey<Partial<VaultSettings>>(SETTINGS_KEY);
  return { ...DEFAULT_SETTINGS, ...(stored || {}) };
}

export async function saveSettings(settings: VaultSettings): Promise<void> {
  await writeKey(SETTINGS_KEY, settings);
  if (isExtensionEnv()) {
    try {
      await chrome.runtime.sendMessage({ type: 'TABVAULT_REFRESH_SETTINGS' });
    } catch {
      // Service worker may be asleep; next wake will read storage
    }
  }
}

export async function loadLicenseState(): Promise<LicenseState> {
  const stored = await readKey<Partial<LicenseState>>(LICENSE_KEY);
  if (stored && typeof stored.isPro === 'boolean') {
    return {
      ...DEFAULT_LICENSE_STATE,
      ...stored,
    };
  }
  return DEFAULT_LICENSE_STATE;
}

export async function saveLicenseState(state: LicenseState): Promise<void> {
  await writeKey(LICENSE_KEY, state);
}

export function createId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/**
 * Strictly local-first favicon resolver.
 * Never sends saved user domains to third-party favicon lookup services (e.g. google.com/s2/favicons).
 * Only uses a tab's already-captured favIconUrl (http/https/data:image) or falls back to
 * an in-component letter badge when absent.
 */
export function getFaviconFallback(_url: string, favIconUrl?: string): string {
  const clean = (favIconUrl || '').trim();
  if (!clean) return '';
  if (
    clean.startsWith('https://') ||
    clean.startsWith('http://') ||
    clean.startsWith('data:image/')
  ) {
    return clean;
  }
  return '';
}
