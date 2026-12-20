import type { VaultData } from '../types/vault';

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function dateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

export function exportVaultToJson(vault: VaultData): void {
  const payload = {
    app: 'TabVault',
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    spaces: vault.spaces,
    collections: vault.collections,
  };
  triggerDownload(
    JSON.stringify(payload, null, 2),
    `tabvault-backup-${dateStamp()}.json`,
    'application/json;charset=utf-8'
  );
}

export function exportVaultToMarkdown(vault: VaultData): void {
  const lines: string[] = [
    '# TabVault Export',
    '',
    `> Exported on ${new Date().toLocaleString()} · Local-First Tab Workspace`,
    '',
  ];

  for (const space of vault.spaces) {
    const cols = vault.collections.filter((c) => c.spaceId === space.id);
    if (cols.length === 0) continue;
    lines.push(`## ${space.icon} ${space.name}`, '');
    for (const col of cols) {
      lines.push(`### ${col.name} (${col.tabs.length})`);
      if (col.description) {
        lines.push(`_${col.description}_`);
      }
      lines.push('');
      for (const tab of col.tabs) {
        const safeTitle = tab.title.replace(/\[/g, '\\[').replace(/\]/g, '\\]');
        lines.push(`- [${safeTitle}](${tab.url})`);
      }
      lines.push('');
    }
  }

  triggerDownload(
    lines.join('\n'),
    `tabvault-links-${dateStamp()}.md`,
    'text/markdown;charset=utf-8'
  );
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function exportVaultToBookmarksHtml(vault: VaultData): void {
  const unixNow = Math.floor(Date.now() / 1000);
  const parts: string[] = [
    '<!DOCTYPE NETSCAPE-Bookmark-file-1>',
    '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">',
    '<TITLE>TabVault Bookmarks</TITLE>',
    '<H1>TabVault Bookmarks</H1>',
    '<DL><p>',
  ];

  for (const space of vault.spaces) {
    const cols = vault.collections.filter((c) => c.spaceId === space.id);
    if (cols.length === 0) continue;
    parts.push(`  <DT><H3 ADD_DATE="${unixNow}">${escapeHtml(space.name)}</H3>`);
    parts.push('  <DL><p>');
    for (const col of cols) {
      parts.push(`    <DT><H3 ADD_DATE="${unixNow}">${escapeHtml(col.name)}</H3>`);
      parts.push('    <DL><p>');
      for (const tab of col.tabs) {
        parts.push(
          `      <DT><A HREF="${escapeHtml(tab.url)}" ADD_DATE="${unixNow}">${escapeHtml(
            tab.title
          )}</A>`
        );
      }
      parts.push('    </DL><p>');
    }
    parts.push('  </DL><p>');
  }

  parts.push('</DL><p>');
  triggerDownload(
    parts.join('\n'),
    `tabvault-bookmarks-${dateStamp()}.html`,
    'text/html;charset=utf-8'
  );
}

export function exportVaultToOneTabText(vault: VaultData): void {
  const blocks: string[] = [];
  for (const col of vault.collections) {
    if (col.tabs.length === 0) continue;
    const lines = col.tabs.map((t) => `${t.url} | ${t.title}`);
    blocks.push(lines.join('\n'));
  }
  triggerDownload(
    blocks.join('\n\n'),
    `tabvault-onetab-${dateStamp()}.txt`,
    'text/plain;charset=utf-8'
  );
}
