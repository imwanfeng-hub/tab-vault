export type ViewMode = 'popup' | 'sidepanel' | 'dashboard';

export type SpaceColor =
  | 'emerald'
  | 'cyan'
  | 'indigo'
  | 'amber'
  | 'rose'
  | 'violet';

export interface SavedTab {
  id: string;
  title: string;
  url: string;
  favIconUrl?: string;
  note?: string;
  pinned?: boolean;
  savedAt: string;
}

export interface TabCollection {
  id: string;
  spaceId: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
  collapsed?: boolean;
  tabs: SavedTab[];
}

export interface WorkspaceSpace {
  id: string;
  name: string;
  icon: string;
  color: SpaceColor;
  createdAt: string;
}

export interface LiveTab {
  id: number;
  windowId: number;
  title: string;
  url: string;
  favIconUrl?: string;
  active: boolean;
  pinned: boolean;
  discarded?: boolean;
}

export interface SessionSnapshot {
  id: string;
  label: string;
  trigger: 'auto' | 'manual';
  createdAt: string;
  windowCount: number;
  tabCount: number;
  fingerprint?: string;
  tabs: Array<SavedTab & { windowIndex?: number }>;
}

export type LanguagePref = 'auto' | 'en' | 'zh';
export type Locale = 'en' | 'zh';

export interface VaultSettings {
  autoSnapshotEnabled: boolean;
  snapshotIntervalMin: number;
  showBadgeCount: boolean;
  ignorePinnedOnSave: boolean;
  dedupeOnSave: boolean;
  themeAccent: 'emerald' | 'indigo' | 'cyan';
  language: LanguagePref;
}

export interface LicenseState {
  isPro: boolean;
  licenseKey: string | null;
  instanceId: string | null;
  activatedAt: string | null;
  lastValidatedAt: string | null;
  planName: 'Free' | 'Pro Lifetime';
  provider: 'none' | 'demo-key' | 'creem';
}

export interface VaultData {
  spaces: WorkspaceSpace[];
  collections: TabCollection[];
}

export interface ImportSummary {
  source: 'toby' | 'onetab' | 'chrome-bookmarks' | 'tabvault-json';
  spacesAdded: number;
  collectionsAdded: number;
  tabsAdded: number;
}
