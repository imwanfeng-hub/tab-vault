/**
 * Zero-dependency unit test runner for TabVault core modules.
 * Uses Vite's built-in SSR module loader + Node's native assert so tests run offline in <1s.
 */
import assert from 'node:assert/strict';
import { createServer } from 'vite';

// Minimal localStorage polyfill for Node environment
const memStore = new Map();
globalThis.localStorage = {
  getItem: (k) => (memStore.has(k) ? memStore.get(k) : null),
  setItem: (k, v) => {
    memStore.set(k, String(v));
  },
  removeItem: (k) => {
    memStore.delete(k);
  },
  clear: () => {
    memStore.clear();
  },
};

// Minimal DOMParser polyfill sufficient for Netscape Bookmarks HTML tests
globalThis.DOMParser = class MockDOMParser {
  parseFromString(html) {
    // Parse <H3>Folder</H3> ... <DL> ... <A HREF="url">Title</A>
    const anchors = [];
    const folderRegex = /<h3[^>]*>([^<]*)<\/h3>[\s\S]*?<dl[^>]*>([\s\S]*?)<\/dl>/gi;
    let folderMatch;
    const matchedRanges = [];

    while ((folderMatch = folderRegex.exec(html)) !== null) {
      matchedRanges.push([folderMatch.index, folderMatch.index + folderMatch[0].length]);
      const folderName = folderMatch[1].trim();
      const body = folderMatch[2];
      const linkRegex = /<a\s+[^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/gi;
      let linkMatch;
      const dlNode = {
        previousElementSibling: { tagName: 'H3', textContent: folderName },
      };
      while ((linkMatch = linkRegex.exec(body)) !== null) {
        const href = linkMatch[1];
        const textContent = linkMatch[2];
        anchors.push({
          textContent,
          getAttribute: (attr) => (attr === 'href' ? href : null),
          closest: (sel) => (sel === 'dl' ? dlNode : null),
        });
      }
    }

    return {
      querySelectorAll: (sel) => (sel === 'a[href]' ? anchors : []),
    };
  }
};

const server = await createServer({
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'silent',
});

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    memStore.clear();
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err instanceof Error ? err.stack || err.message : String(err)}`);
  }
}

try {
  const storage = await server.ssrLoadModule('/src/lib/storage.ts');
  const bridge = await server.ssrLoadModule('/src/lib/chromeBridge.ts');
  const importer = await server.ssrLoadModule('/src/lib/importer.ts');
  const license = await server.ssrLoadModule('/src/lib/license.ts');
  const i18n = await server.ssrLoadModule('/src/lib/i18n.ts');

  const baseVault = {
    spaces: [
      {
        id: 'space_work',
        name: 'Work',
        icon: '🚀',
        color: 'emerald',
        createdAt: '2026-12-20T00:00:00.000Z',
      },
    ],
    collections: [],
  };

  console.log('\nTabVault Core Tests');
  console.log('───────────────────');

  await test('Privacy-first favicon never sends domains to Google or allows javascript:', () => {
    assert.equal(storage.getFaviconFallback('https://secret-intranet.corp/dashboard'), '');
    assert.equal(storage.getFaviconFallback('https://example.com', 'javascript:alert(1)'), '');
    assert.equal(
      storage.getFaviconFallback('https://example.com', 'https://example.com/favicon.ico'),
      'https://example.com/favicon.ico'
    );
    assert.equal(
      storage.getFaviconFallback('https://example.com', 'data:image/png;base64,AAA='),
      'data:image/png;base64,AAA='
    );
  });

  await test('isSaveableUrl filters internal browser and unsafe schemes', () => {
    assert.equal(bridge.isSaveableUrl('https://github.com'), true);
    assert.equal(bridge.isSaveableUrl('http://localhost:5176'), true);
    assert.equal(bridge.isSaveableUrl('file:///C:/notes.html'), true);
    assert.equal(bridge.isSaveableUrl('chrome://extensions'), false);
    assert.equal(bridge.isSaveableUrl('edge://settings'), false);
    assert.equal(bridge.isSaveableUrl('javascript:alert(1)'), false);
    assert.equal(bridge.isSaveableUrl('about:blank'), false);
  });

  await test('normalizeUrlForDedupe & findDuplicateLiveTabs work across multiple windows', () => {
    assert.equal(
      bridge.normalizeUrlForDedupe('https://react.dev/learn/#hooks'),
      'https://react.dev/learn'
    );
    const dups = bridge.findDuplicateLiveTabs([
      { id: 1, windowId: 1, title: 'Docs', url: 'https://vite.dev/guide/', active: true, pinned: false },
      { id: 2, windowId: 2, title: 'Docs Copy', url: 'https://vite.dev/guide#intro', active: false, pinned: false },
      { id: 3, windowId: 2, title: 'Unique', url: 'https://react.dev', active: false, pinned: false },
    ]);
    assert.deepEqual(
      dups.map((t) => t.id),
      [2]
    );
  });

  await test('Toby classic JSON import deduplicates URLs and keeps favIconUrl strictly local', () => {
    const raw = JSON.stringify({
      version: 3,
      lists: [
        {
          title: 'Frontend Stack',
          cards: [
            { title: 'React', url: 'https://react.dev/' },
            { customTitle: 'React Duplicate', url: 'https://react.dev#top' },
            { title: 'Blocked', url: 'chrome://settings' },
          ],
        },
      ],
    });
    const { nextVault, summary } = importer.parseAndMergeImport(raw, baseVault, 'space_work', 3);
    assert.equal(summary.source, 'toby');
    assert.equal(summary.collectionsAdded, 1);
    assert.equal(summary.tabsAdded, 1);
    assert.equal(nextVault.collections[0].tabs[0].favIconUrl, '');
  });

  await test('Toby groups import respects Free Plan Space limit gracefully', () => {
    const raw = JSON.stringify({
      groups: [
        { name: 'Group A', lists: [{ title: 'L1', cards: [{ title: 'A', url: 'https://a.dev' }] }] },
        { name: 'Group B', lists: [{ title: 'L2', cards: [{ title: 'B', url: 'https://b.dev' }] }] },
      ],
    });
    const { nextVault, summary } = importer.parseAndMergeImport(raw, baseVault, 'space_work', 2);
    assert.equal(summary.spacesAdded, 1);
    assert.equal(nextVault.spaces.length, 2);
    assert.equal(summary.collectionsAdded, 2);
  });

  await test('OneTab text import supports blank-line groups, headings, Markdown links & filters XSS', () => {
    const raw = [
      'https://github.com | GitHub',
      'https://developer.mozilla.org | MDN',
      '',
      '# Reading List',
      '- [Obsidian](https://obsidian.md)',
      'javascript:alert(1) | XSS',
    ].join('\n');
    const { nextVault, summary } = importer.parseAndMergeImport(raw, baseVault, 'space_work', null);
    assert.equal(summary.source, 'onetab');
    assert.equal(summary.collectionsAdded, 2);
    assert.equal(summary.tabsAdded, 3);
    assert.equal(nextVault.collections[1].name, 'Reading List');
  });

  await test('Netscape Bookmarks HTML import maps folder headings', () => {
    const html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
      <DL><p>
        <DT><H3>Dev Tools</H3>
        <DL><p>
          <DT><A HREF="https://vite.dev">Vite</A>
          <DT><A HREF="https://tailwindcss.com">Tailwind</A>
        </DL><p>
      </DL><p>`;
    const { nextVault, summary } = importer.parseAndMergeImport(html, baseVault, 'space_work', null);
    assert.equal(summary.source, 'chrome-bookmarks');
    assert.equal(summary.collectionsAdded, 1);
    assert.equal(summary.tabsAdded, 2);
    assert.equal(nextVault.collections[0].name, 'Dev Tools');
  });

  await test('TabVault backup JSON import remaps spaces and collections', () => {
    const backup = JSON.stringify({
      app: 'TabVault',
      schemaVersion: 1,
      spaces: [{ id: 's1', name: 'Research', icon: '🧠', color: 'cyan', createdAt: '2026-12-20T00:00:00Z' }],
      collections: [
        {
          id: 'c1',
          spaceId: 's1',
          name: 'Papers',
          createdAt: '2026-12-20T00:00:00Z',
          updatedAt: '2026-12-20T00:00:00Z',
          tabs: [{ id: 't1', title: 'Local-First', url: 'https://inkandswitch.com/local-first/', savedAt: '2026-12-20T00:00:00Z' }],
        },
      ],
    });
    const { nextVault, summary } = importer.parseAndMergeImport(backup, baseVault, 'space_work', null);
    assert.equal(summary.source, 'tabvault-json');
    assert.equal(summary.spacesAdded, 1);
    assert.equal(summary.tabsAdded, 1);
    assert.equal(nextVault.spaces.some((s) => s.name === 'Research'), true);
  });

  await test('License key masking & demo activation/deactivation flow', async () => {
    assert.equal(license.maskLicenseKey('CREEM-ABCD-1234-WXYZ'), 'CREEM••••WXYZ');
    assert.equal(license.maskLicenseKey('SHORT'), 'SHORT');
    assert.equal(license.maskLicenseKey(null), '');

    const res = await license.activateProLicense(license.DEMO_PRO_LICENSE_KEY);
    assert.equal(res.ok, true);
    assert.equal(res.licenseState?.isPro, true);
    assert.equal(res.licenseState?.provider, 'demo-key');

    const deactivated = await license.deactivateProLicense(res.licenseState);
    assert.equal(deactivated.licenseState.isPro, false);
  });

  await test('i18n dictionaries have 100% EN/ZH key parity, matching placeholders & working interpolation', () => {
    const enDict = i18n.TRANSLATIONS.en;
    const zhDict = i18n.TRANSLATIONS.zh;
    const enKeys = Object.keys(enDict).sort();
    const zhKeys = Object.keys(zhDict).sort();
    assert.deepEqual(zhKeys, enKeys);

    const extractPlaceholders = (str) =>
      Array.from(new Set((str.match(/\{[a-zA-Z0-9_]+\}/g) || []).sort()));

    for (const key of enKeys) {
      assert.ok(enDict[key].trim().length > 0, `Empty EN string for key: ${key}`);
      assert.ok(zhDict[key].trim().length > 0, `Empty ZH string for key: ${key}`);
      assert.deepEqual(
        extractPlaceholders(zhDict[key]),
        extractPlaceholders(enDict[key]),
        `Placeholder mismatch for key: ${key}`
      );
    }

    assert.equal(
      i18n.translate('zh', 'toastSavedToCol', { count: 3, name: 'Work' }),
      '已保存 3 个标签页到“Work”。'
    );
    assert.equal(
      i18n.translate('en', 'toastSavedToCol', { count: 3, name: 'Work' }),
      'Saved 3 tabs to "Work".'
    );
    assert.equal(i18n.resolveLocale('en'), 'en');
    assert.equal(i18n.resolveLocale('zh'), 'zh');
    assert.ok(['en', 'zh'].includes(i18n.resolveLocale('auto')));
  });

  console.log(`\nResult: ${passed} passed, ${failed} failed\n`);
  if (failed > 0) {
    process.exitCode = 1;
  }
} finally {
  await server.close();
}
