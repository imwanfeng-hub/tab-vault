import type {
  ImportSummary,
  SavedTab,
  SpaceColor,
  TabCollection,
  VaultData,
  WorkspaceSpace,
} from '../types/vault';
import { createId, getFaviconFallback } from './storage';
import { isSaveableUrl, normalizeUrlForDedupe } from './chromeBridge';

interface ParsedImportResult {
  source: ImportSummary['source'];
  spaces: WorkspaceSpace[];
  collections: TabCollection[];
}

const COLORS: SpaceColor[] = ['emerald', 'cyan', 'indigo', 'amber', 'violet', 'rose'];

function pickColor(idx: number): SpaceColor {
  return COLORS[idx % COLORS.length];
}

function sanitizeTab(rawTitle: string | undefined, rawUrl: string | undefined, fav?: string): SavedTab | null {
  const url = (rawUrl || '').trim();
  if (!isSaveableUrl(url)) return null;
  const title = (rawTitle || '').trim() || url;
  return {
    id: createId('tab'),
    title,
    url,
    favIconUrl: getFaviconFallback(url, fav),
    savedAt: new Date().toISOString(),
  };
}

/**
 * Parses Toby JSON export files (supports classic lists[] and newer groups/spaces JSON).
 */
function parseTobyJson(obj: Record<string, unknown>, targetSpaceId: string): ParsedImportResult {
  const now = new Date().toISOString();
  const spaces: WorkspaceSpace[] = [];
  const collections: TabCollection[] = [];

  // Format A: Toby standard export { version: 3|4, lists: [{ title, cards: [{ title, customTitle, url }] }] }
  if (Array.isArray(obj.lists)) {
    for (const list of obj.lists as Array<Record<string, unknown>>) {
      const cards = Array.isArray(list.cards) ? (list.cards as Array<Record<string, unknown>>) : [];
      const tabs: SavedTab[] = [];
      for (const card of cards) {
        const title =
          (typeof card.customTitle === 'string' && card.customTitle.trim()) ||
          (typeof card.title === 'string' ? card.title : '');
        const url = typeof card.url === 'string' ? card.url : '';
        const t = sanitizeTab(title, url);
        if (t) tabs.push(t);
      }
      if (tabs.length > 0) {
        collections.push({
          id: createId('col'),
          spaceId: targetSpaceId,
          name: typeof list.title === 'string' && list.title.trim() ? list.title.trim() : 'Toby Collection',
          description: 'Imported from Toby',
          createdAt: now,
          updatedAt: now,
          tabs,
        });
      }
    }
  }

  // Format B: Toby organizations/groups export { groups: [{ name, lists: [...] }] }
  if (Array.isArray(obj.groups)) {
    (obj.groups as Array<Record<string, unknown>>).forEach((grp, idx) => {
      const grpName =
        typeof grp.name === 'string' && grp.name.trim()
          ? grp.name.trim()
          : `Toby Space ${idx + 1}`;
      const newSpaceId = createId('space');
      const grpLists = Array.isArray(grp.lists) ? (grp.lists as Array<Record<string, unknown>>) : [];
      let addedAny = false;

      for (const list of grpLists) {
        const cards = Array.isArray(list.cards) ? (list.cards as Array<Record<string, unknown>>) : [];
        const tabs: SavedTab[] = [];
        for (const card of cards) {
          const title =
            (typeof card.customTitle === 'string' && card.customTitle.trim()) ||
            (typeof card.title === 'string' ? card.title : '');
          const url = typeof card.url === 'string' ? card.url : '';
          const t = sanitizeTab(title, url);
          if (t) tabs.push(t);
        }
        if (tabs.length > 0) {
          addedAny = true;
          collections.push({
            id: createId('col'),
            spaceId: newSpaceId,
            name: typeof list.title === 'string' && list.title.trim() ? list.title.trim() : 'Toby Collection',
            description: 'Imported from Toby',
            createdAt: now,
            updatedAt: now,
            tabs,
          });
        }
      }

      if (addedAny) {
        spaces.push({
          id: newSpaceId,
          name: grpName,
          icon: '📦',
          color: pickColor(idx),
          createdAt: now,
        });
      }
    });
  }

  return { source: 'toby', spaces, collections };
}

/**
 * Parses OneTab exported plain text:
 *   https://example.com | Example Title
 *   https://foo.dev | Foo Docs
 *   (blank line separates groups)
 */
function parseOneTabText(rawText: string, targetSpaceId: string): ParsedImportResult {
  const now = new Date().toISOString();
  const blocks = rawText
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  const collections: TabCollection[] = [];

  blocks.forEach((block, idx) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const tabs: SavedTab[] = [];
    let groupHeading = '';

    for (const line of lines) {
      const pipeIdx = line.indexOf('|');
      if (pipeIdx > 0) {
        const left = line.slice(0, pipeIdx).trim();
        const right = line.slice(pipeIdx + 1).trim();
        const t = sanitizeTab(right, left);
        if (t) {
          tabs.push(t);
          continue;
        }
      }

      // Also support raw URLs or Markdown links `- [Title](url)`
      const mdMatch = line.match(/^[-*]?\s*\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/i);
      if (mdMatch) {
        const t = sanitizeTab(mdMatch[1], mdMatch[2]);
        if (t) {
          tabs.push(t);
          continue;
        }
      }

      if (isSaveableUrl(line)) {
        const t = sanitizeTab(line, line);
        if (t) {
          tabs.push(t);
          continue;
        }
      }

      if (!groupHeading && tabs.length === 0) {
        groupHeading = line.replace(/^#+\s*/, '');
      }
    }

    if (tabs.length > 0) {
      collections.push({
        id: createId('col'),
        spaceId: targetSpaceId,
        name: groupHeading || `OneTab Group #${idx + 1}`,
        description: 'Imported from OneTab',
        createdAt: now,
        updatedAt: now,
        tabs,
      });
    }
  });

  return { source: 'onetab', spaces: [], collections };
}

/**
 * Parses standard Netscape Bookmarks HTML (Chrome / Edge / Firefox / Brave export).
 */
function parseChromeBookmarksHtml(html: string, targetSpaceId: string): ParsedImportResult {
  const now = new Date().toISOString();
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const collections: TabCollection[] = [];

  const folderMap = new Map<string, SavedTab[]>();

  const anchors = Array.from(doc.querySelectorAll('a[href]'));
  for (const a of anchors) {
    const href = a.getAttribute('href') || '';
    const icon = a.getAttribute('icon') || '';
    const tab = sanitizeTab(a.textContent || href, href, icon);
    if (!tab) continue;

    // Walk up nearest DL -> previous sibling H3 to determine folder name
    let folderName = 'Imported Bookmarks';
    const dl = a.closest('dl');
    if (dl) {
      let prev: Element | null = dl.previousElementSibling;
      while (prev && prev.tagName !== 'H3') {
        prev = prev.previousElementSibling;
      }
      if (prev?.textContent?.trim()) {
        folderName = prev.textContent.trim();
      }
    }

    const bucket = folderMap.get(folderName) || [];
    bucket.push(tab);
    folderMap.set(folderName, bucket);
  }

  for (const [folderName, tabs] of folderMap.entries()) {
    if (tabs.length === 0) continue;
    collections.push({
      id: createId('col'),
      spaceId: targetSpaceId,
      name: folderName,
      description: 'Imported from Browser Bookmarks HTML',
      createdAt: now,
      updatedAt: now,
      tabs,
    });
  }

  return { source: 'chrome-bookmarks', spaces: [], collections };
}

/**
 * Parses TabVault native JSON backup files.
 */
function parseTabVaultJson(obj: Record<string, unknown>, fallbackSpaceId: string): ParsedImportResult {
  const now = new Date().toISOString();
  const rawSpaces = Array.isArray(obj.spaces) ? (obj.spaces as WorkspaceSpace[]) : [];
  const rawCollections = Array.isArray(obj.collections)
    ? (obj.collections as TabCollection[])
    : [];

  const spaceIdMap = new Map<string, string>();
  const spaces: WorkspaceSpace[] = rawSpaces.map((s, idx) => {
    const newId = createId('space');
    spaceIdMap.set(s.id, newId);
    return {
      id: newId,
      name: s.name || `Imported Space ${idx + 1}`,
      icon: s.icon || '📁',
      color: s.color || pickColor(idx),
      createdAt: s.createdAt || now,
    };
  });

  const collections: TabCollection[] = rawCollections
    .map((c) => {
      const tabs = (Array.isArray(c.tabs) ? c.tabs : [])
        .map((t) => sanitizeTab(t.title, t.url, t.favIconUrl))
        .filter((t): t is SavedTab => Boolean(t));
      return {
        id: createId('col'),
        spaceId: spaceIdMap.get(c.spaceId) || spaces[0]?.id || fallbackSpaceId,
        name: c.name || 'Imported Collection',
        description: c.description,
        createdAt: c.createdAt || now,
        updatedAt: now,
        tabs,
      };
    })
    .filter((c) => c.tabs.length > 0);

  return { source: 'tabvault-json', spaces, collections };
}

/**
 * Auto-detects format (Toby JSON / TabVault JSON / Chrome Bookmarks HTML / OneTab Text)
 * and merges into current VaultData without duplicates.
 */
export function parseAndMergeImport(
  rawInput: string,
  currentVault: VaultData,
  targetSpaceId: string,
  maxSpacesAllowed: number | null
): { nextVault: VaultData; summary: ImportSummary } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Import input is empty. Paste text or upload a file first.');
  }

  let parsed: ParsedImportResult;

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    let json: unknown;
    try {
      json = JSON.parse(trimmed);
    } catch {
      throw new Error('Invalid JSON file. Please verify your Toby or TabVault export file.');
    }

    if (typeof json === 'object' && json !== null && !Array.isArray(json)) {
      const obj = json as Record<string, unknown>;
      if (obj.app === 'TabVault' || (Array.isArray(obj.spaces) && Array.isArray(obj.collections))) {
        parsed = parseTabVaultJson(obj, targetSpaceId);
      } else if (Array.isArray(obj.lists) || Array.isArray(obj.groups)) {
        parsed = parseTobyJson(obj, targetSpaceId);
      } else {
        throw new Error(
          'Unrecognized JSON schema. Supported: Toby export JSON (lists/groups) or TabVault backup JSON.'
        );
      }
    } else {
      throw new Error('Expected a JSON object from Toby or TabVault.');
    }
  } else if (/<dl>|<!doctype\s+netscape-bookmark-file/i.test(trimmed) || /<a\s+href=/i.test(trimmed)) {
    parsed = parseChromeBookmarksHtml(trimmed, targetSpaceId);
  } else {
    parsed = parseOneTabText(trimmed, targetSpaceId);
  }

  if (parsed.collections.length === 0) {
    throw new Error(
      'No valid HTTP/HTTPS tabs were found in the imported data. Check the format and try again.'
    );
  }

  // Respect free space limit gracefully by routing extra imported spaces into targetSpaceId
  const nextSpaces = [...currentVault.spaces];
  const remappedSpaces = new Map<string, string>();
  let spacesAdded = 0;

  for (const sp of parsed.spaces) {
    const existingByName = nextSpaces.find(
      (x) => x.name.toLowerCase() === sp.name.toLowerCase()
    );
    if (existingByName) {
      remappedSpaces.set(sp.id, existingByName.id);
      continue;
    }
    if (maxSpacesAllowed !== null && nextSpaces.length >= maxSpacesAllowed) {
      remappedSpaces.set(sp.id, targetSpaceId);
      continue;
    }
    nextSpaces.push(sp);
    remappedSpaces.set(sp.id, sp.id);
    spacesAdded += 1;
  }

  let tabsAdded = 0;
  const importedCollections: TabCollection[] = parsed.collections.map((col) => {
    const resolvedSpaceId = remappedSpaces.get(col.spaceId) || targetSpaceId;
    // Deduplicate tabs within each imported collection
    const seen = new Set<string>();
    const dedupedTabs = col.tabs.filter((t) => {
      const norm = normalizeUrlForDedupe(t.url);
      if (seen.has(norm)) return false;
      seen.add(norm);
      return true;
    });
    tabsAdded += dedupedTabs.length;
    return {
      ...col,
      spaceId: resolvedSpaceId,
      tabs: dedupedTabs,
    };
  });

  const nextVault: VaultData = {
    spaces: nextSpaces,
    collections: [...importedCollections, ...currentVault.collections],
  };

  return {
    nextVault,
    summary: {
      source: parsed.source,
      spacesAdded,
      collectionsAdded: importedCollections.length,
      tabsAdded,
    },
  };
}
