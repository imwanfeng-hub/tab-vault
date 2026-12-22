import { createContext, useContext } from 'react';
import type { LanguagePref, Locale } from '../types/vault';

const en = {
  // Common / App
  loading: 'Loading TabVault...',
  brandSubtitle: 'Local Tab Workspace',
  brandSubtitlePopup: '100% Local · No New-Tab Hijack',
  webPreviewMode: 'Web Preview Mode:',
  switchToWorkbench: 'Switch to Full Workbench',
  sidePanel: 'Side Panel',
  workbench: 'Workbench',
  popup: 'Popup',
  fullView: 'Full View',
  proBadge: 'PRO',
  proPriceShort: '$15 Pro',
  add: 'Add',
  cancel: 'Cancel',
  done: 'Done',
  open: 'Open',
  hide: 'Hide',
  show: 'Show',
  pin: 'PIN',
  langToggleTitle: 'Switch language (EN / 中文)',

  // Sidebar & Navigation
  spacesHeader: 'Spaces ({count})',
  newSpaceTitle: 'New Space',
  spaceNamePlaceholder: 'Space name...',
  allSpaces: 'All Spaces',
  allShort: 'All ({count})',
  removeSpaceTitle: 'Remove Space',
  toolsHeader: 'Tools',
  importTobyOneTab: 'Import Toby / OneTab',
  crashSnapshots: 'Crash Snapshots',
  settingsExport: 'Settings & Export',
  proActiveTitle: 'Pro Lifetime Active',
  proActiveDesc: 'Unlimited Spaces & Snapshots',
  proCardTitle: 'TabVault Pro · $15 Once',
  proCardDesc: 'Unlimited Spaces, 20-point Crash Recovery & Dedupe. Zero subscriptions.',

  // Top bar
  searchPlaceholder: 'Filter saved tabs or press Ctrl+K...',
  importShort: 'Import',
  snapshotsShort: 'Snapshots',
  settingsTitle: 'Settings & Export',

  // Live Open Tabs Panel
  openTabsHeading: 'Open Tabs in Current Window ({count})',
  cleanDuplicatesBtn: 'Clean {count} duplicate',
  cleanDuplicatesBtnPlural: 'Clean {count} duplicates',
  openTabsSubtitle:
    'Save everything into a collection and suspend open tabs to reclaim browser RAM instantly.',
  collectionNameOptional: 'Collection name (optional)',
  saveCloseAll: 'Save & Close All',
  saveKeep: 'Save & Keep',
  allCleared: 'All open tabs cleared! Your RAM says thank you.',
  reloadDemoTabs: 'Reload Demo Tabs',
  jumpToTitle: 'Jump to {url}',
  saveSingleTabTitle: 'Save this tab to vault',
  closeTabTitle: 'Close tab',

  // Collections Section
  allSavedCollections: 'All Saved Collections',
  collectionsFallbackTitle: 'Collections',
  collectionsStats: '{cols} collection · {tabs} total saved tabs',
  collectionsStatsPlural: '{cols} collections · {tabs} total saved tabs',
  newCollection: 'New Collection',
  newCollectionDefaultName: 'New Collection',
  noMatchingTabs: 'No matching tabs found',
  spaceCleanTitle: 'This space is clean and ready',
  noMatchingHint: 'Try a different keyword or press Ctrl+K to search across all Spaces.',
  spaceCleanHint:
    'Save your open tabs above with one click, or migrate your existing collections from Toby, OneTab, or Chrome Bookmarks in seconds.',
  importFromTobyBtn: 'Import from Toby / OneTab',

  // CollectionCard
  toggleCollapse: 'Toggle collapse',
  openAll: 'Open All',
  openAllCurrentTitle: 'Open all tabs in current window',
  openAllNewWindowTitle: 'Open all tabs in a brand new browser window',
  addLinkManualTitle: 'Add link manually',
  renameCollectionTitle: 'Rename collection',
  moveToSpaceTitle: 'Move to another Space',
  moveToSpaceMenuHeader: 'Move to Space',
  deleteCollectionTitle: 'Delete collection',
  titleOptionalPlaceholder: 'Title (optional)',
  openTabTitle: 'Open tab',
  copyUrlTitle: 'Copy URL',
  removeFromCollectionTitle: 'Remove from collection',
  invalidUrlProtocol: 'Only http:// and https:// URLs are supported.',
  invalidUrlFormat: 'Please enter a valid URL (e.g. https://example.com).',

  // QuickPopup
  openSidePanelTitle: 'Open Side Panel',
  openWorkbenchTitle: 'Open Full Workbench',
  currentWindow: 'Current Window',
  saveableTabCount: '{count} saveable tab',
  saveableTabCountPlural: '{count} saveable tabs',
  popupColPlaceholder: 'Collection title (optional, auto-dated)',
  saveAndClose: 'Save & Close',
  saveAndKeep: 'Save & Keep',
  duplicatesDetected: '{count} duplicate tab detected',
  duplicatesDetectedPlural: '{count} duplicate tabs detected',
  cleanAction: 'Clean',
  cleanActionPro: 'Clean (Pro)',
  recentCollections: 'Recent Collections',
  viewAllCount: 'View all ({count})',
  noSavedCollectionsPopup:
    'No saved collections yet. Save your open tabs or import from Toby / OneTab below.',
  tabsCount: '{count} tabs',

  // CommandPalette
  cmdPlaceholder: 'Jump to open tab or search saved collections...',
  cmdEmpty: 'No matching open or saved tabs found for "{query}".',
  cmdBadgeOpen: 'Open Tab',
  cmdBadgeSaved: 'Saved',
  cmdFooterHint: '↑↓ Navigate · Enter Open/Jump · Esc Close',
  cmdResultsCount: '{count} results',

  // ImportModal
  importModalTitle: '1-Click Migration & Import',
  importModalSubtitle:
    'Escape subscription lock-in — auto-detects Toby, OneTab, Chrome Bookmarks & TabVault JSON',
  importTobyTitle: 'Toby JSON',
  importTobyDesc: 'Toby → Account → Export JSON',
  importOneTabTitle: 'OneTab Text',
  importOneTabDesc: 'OneTab → Export / Import URLs',
  importBookmarksTitle: 'Bookmarks HTML',
  importBookmarksDesc: 'Chrome / Edge / Firefox export',
  importIntoSpace: 'Import into Space:',
  chooseFileBtn: 'Choose File (.json / .txt / .html)',
  orPasteDirect: 'Or paste exported content directly:',
  tryTobySample: 'Try Toby Sample',
  tryOneTabSample: 'Try OneTab Sample',
  importTextareaPlaceholder:
    'Paste Toby JSON ({ "lists": [...] }), OneTab URLs (https://... | Title), Chrome bookmarks.html, or TabVault backup JSON...',
  importFooterPrivacy:
    '100% free & parsed locally in your browser — nothing leaves your device.',
  importSubmitBtn: 'Import Into Vault',
  importReadFileError: 'Failed to read selected file.',
  importGenericError: 'Import failed.',

  // SnapshotsModal
  snapshotsModalTitle: 'Crash-Proof Session Snapshots',
  snapshotsModalSubtitle:
    'Automatic local time-machine backups so browser crashes never wipe your tabs again',
  snapshotLabelPlaceholder: 'Optional label (e.g. Before OS update)',
  snapshotSavingBtn: 'Saving...',
  snapshotTakeNowBtn: 'Take Snapshot Now',
  snapshotsEmpty:
    'No snapshots recorded yet. Click "Take Snapshot Now" to capture your current browser windows.',
  snapshotManualBadge: 'Manual',
  snapshotAutoBadge: 'Auto',
  snapshotMeta: '{tabs} tabs across {windows} window',
  snapshotMetaPlural: '{tabs} tabs across {windows} windows',
  unlockHistoryPro: 'Unlock History (Pro)',
  restoreWindowBtn: 'Restore Window',
  saveAsCollectionTitle: 'Save as permanent collection',
  deleteSnapshotTitle: 'Delete snapshot',
  moreTabsPill: '+{count} more',
  snapshotsFreeFooter:
    'Free plan keeps your latest {limit} snapshots accessible. Upgrade once ($15) for 20-point time-machine history.',
  goProLifetime: 'Go Pro Lifetime',

  // SettingsModal
  settingsModalTitle: 'Preferences & Data Export',
  settingsModalSubtitle:
    'Your data lives 100% locally in your browser — export anytime with zero lock-in',
  behaviorSafetyHeader: 'Behavior & Safety',
  languageSettingTitle: 'Interface language',
  languageSettingDesc: 'Follow browser language automatically or switch between English and Chinese',
  languageAuto: 'Auto (Browser)',
  languageEn: 'English',
  languageZh: '简体中文',
  ignorePinnedTitle: 'Ignore pinned tabs when saving window',
  ignorePinnedDesc: 'Keep Gmail, Calendar, or Slack pinned open during "Save & Close"',
  dedupeOnSaveTitle: 'Auto-deduplicate URLs on save',
  dedupeOnSaveDesc: 'Automatically collapse identical URLs into a single clean item',
  showBadgeTitle: 'Show open tab count badge on toolbar icon',
  showBadgeDesc: 'Displays live count of active tabs in your current window',
  autoSnapshotTitle: 'Automatic crash-recovery snapshots',
  autoSnapshotDesc: 'Quietly backs up open windows in local storage every {min} minutes',
  minutesUnit: '{min} min',
  exportHeader: 'Export & Local Backup',
  unlockAllFormats: 'Unlock all formats ($15)',
  exportJsonTitle: 'TabVault JSON',
  exportJsonDesc: 'Full lossless backup (Free)',
  exportMdTitle: 'Markdown (.md)',
  exportMdDesc: 'Obsidian & Notion ready',
  exportHtmlTitle: 'Bookmarks HTML',
  exportHtmlDesc: 'Chrome / Edge compatible',
  exportOneTabTitle: 'OneTab Text (.txt)',
  exportOneTabDesc: 'Universal URL | Title list',
  settingsFooterVersion: 'TabVault v1.0.1 · Local-First Vault Series',

  // ProModal
  closeProModalAria: 'Close Pro modal',
  proBannerPill: 'Anti-Subscription Lifetime License',
  proOneTimePayment: 'one-time payment',
  proComparePrice: '$72+/yr elsewhere',
  proBannerSub: 'Escape Toby & Workona recurring fees. Unlock everything locally forever.',
  proPerk1: 'Unlimited Spaces & Collections (no 3-Space cap)',
  proPerk2: 'Full 20-point Crash-Recovery Time Machine snapshots',
  proPerk3: '1-Click Duplicate Tab Cleaner across open windows',
  proPerk4: 'Export to Markdown (Obsidian/Notion), Bookmarks HTML & OneTab',
  proPerk5: '100% Local-First · Pay once, use forever — zero monthly subscription',
  proActiveBannerTitle: 'TabVault Pro Lifetime Active',
  proReleasing: 'Releasing...',
  proDeactivateBtn: 'Deactivate / Reset',
  proKeyLine: 'Key: {key} ({provider})',
  proGetLifetimeCta: 'Get Lifetime License (${price}) via Creem',
  proAlreadyHaveKey: 'Already have a License Key?',
  proTestKeyBtn: 'Test Key: {key}',
  proKeyPlaceholderDemo: 'Enter license key (e.g. {key})',
  proKeyPlaceholderProd: 'Paste your Creem license key',
  proChecking: 'Checking...',
  proActivateBtn: 'Activate',

  // Toasts & Dynamic Messages
  toastLicenseRevoked: 'Your Pro license is no longer active and has reverted to Free.',
  toastNoSaveableTabs: 'No saveable open tabs found in this window.',
  toastSavedAndClosed: 'Saved {count} tabs & cleared window memory!',
  toastSavedToCol: 'Saved {count} tabs to "{name}".',
  toastSavedSingleTab: 'Saved "{title}" to Quick Saved Tabs.',
  toastDedupeProOnly: '1-Click Duplicate Cleaner is a Pro Lifetime feature ($15).',
  toastNoDuplicates: 'No duplicate tabs found — your browser is clean!',
  toastClosedDuplicates: 'Closed {count} duplicate tab!',
  toastClosedDuplicatesPlural: 'Closed {count} duplicate tabs!',
  toastOpenedCollection: 'Opened {count} tab from "{name}".',
  toastOpenedCollectionPlural: 'Opened {count} tabs from "{name}".',
  toastOpenedCollectionNewWin: 'Opened {count} tab from "{name}" in a new window.',
  toastOpenedCollectionNewWinPlural: 'Opened {count} tabs from "{name}" in a new window.',
  toastSpaceLimit: 'Free plan includes {limit} Spaces. Upgrade once ($15) for unlimited Spaces.',
  toastSpaceCreated: 'Created Space "{name}".',
  toastNeedOneSpace: 'At least one Space is required.',
  toastSpaceRemoved: 'Removed Space. Collections moved to "{name}".',
  toastImported: 'Imported {tabs} tabs ({cols} collections) from {source}!',
  toastNoTabsToSnapshot: 'No open tabs to snapshot.',
  toastSnapshotCaptured: 'Captured snapshot with {count} tabs.',
  toastSnapshotPromoted: 'Saved snapshot "{label}" as a permanent collection!',
  toastSnapshotRemoved: 'Snapshot removed.',
  toastExported: 'Exported vault as {format}.',
  toastEmptyColCreated: 'Created empty collection. Click + to add links.',
  toastCollectionDeleted: 'Collection deleted.',
  toastCollectionMoved: 'Collection moved.',
  toastLinkAdded: 'Link added to collection.',
  toastLinkCopied: 'Link copied to clipboard.',
  toastCopyFailed: 'Could not copy link.',
  toastJumpedTo: 'Jumped to "{title}".',
  toastRestoredSnapshot: 'Restored {count} tabs from "{label}"!',
  toastSettingsSaved: 'Settings saved.',
  toastLanguageSwitched: 'Switched language to English.',
  quickSavedBucketName: 'Quick Saved Tabs',
  sessionDefaultPrefix: 'Session',
  promotedFromSnapshot: 'Promoted from session snapshot ({time})',
} as const;

export type TranslationKey = keyof typeof en;

const zh: Record<TranslationKey, string> = {
  // Common / App
  loading: '正在加载 TabVault...',
  brandSubtitle: '本地标签页工作区',
  brandSubtitlePopup: '100% 本地存储 · 不劫持新标签页',
  webPreviewMode: '网页预览模式：',
  switchToWorkbench: '切换到完整工作台',
  sidePanel: '侧边栏',
  workbench: '工作台',
  popup: '快捷弹窗',
  fullView: '完整视图',
  proBadge: 'PRO',
  proPriceShort: '$15 买断 Pro',
  add: '添加',
  cancel: '取消',
  done: '完成',
  open: '打开',
  hide: '收起',
  show: '展开',
  pin: '固定',
  langToggleTitle: '切换中英文 (中文 / EN)',

  // Sidebar & Navigation
  spacesHeader: '工作空间 ({count})',
  newSpaceTitle: '新建工作空间',
  spaceNamePlaceholder: '输入空间名称...',
  allSpaces: '全部空间',
  allShort: '全部 ({count})',
  removeSpaceTitle: '删除空间',
  toolsHeader: '工具',
  importTobyOneTab: '导入 Toby / OneTab',
  crashSnapshots: '崩溃恢复快照',
  settingsExport: '设置与数据导出',
  proActiveTitle: 'Pro 永久版已激活',
  proActiveDesc: '无限工作空间与 20 次时光机快照',
  proCardTitle: 'TabVault Pro · $15 永久买断',
  proCardDesc: '无限空间、20 次崩溃恢复快照、一键去重与多格式导出，告别订阅制。',

  // Top bar
  searchPlaceholder: '筛选已保存标签页，或按 Ctrl+K 全局搜索...',
  importShort: '导入',
  snapshotsShort: '快照',
  settingsTitle: '设置与导出',

  // Live Open Tabs Panel
  openTabsHeading: '当前窗口打开的标签页 ({count})',
  cleanDuplicatesBtn: '清理 {count} 个重复标签',
  cleanDuplicatesBtnPlural: '清理 {count} 个重复标签',
  openTabsSubtitle: '一键收纳当前窗口标签页并关闭，立即释放浏览器内存。',
  collectionNameOptional: '集合名称（可选，默认按时间）',
  saveCloseAll: '保存并全部关闭',
  saveKeep: '保存并保留',
  allCleared: '当前窗口标签已清空，浏览器内存瞬间轻松！',
  reloadDemoTabs: '重置演示标签页',
  jumpToTitle: '跳转到 {url}',
  saveSingleTabTitle: '保存此标签页到工作区',
  closeTabTitle: '关闭此标签页',

  // Collections Section
  allSavedCollections: '全部已保存集合',
  collectionsFallbackTitle: '标签页集合',
  collectionsStats: '{cols} 个集合 · 共 {tabs} 个已保存标签页',
  collectionsStatsPlural: '{cols} 个集合 · 共 {tabs} 个已保存标签页',
  newCollection: '新建集合',
  newCollectionDefaultName: '新建集合',
  noMatchingTabs: '没有找到匹配的标签页',
  spaceCleanTitle: '当前空间非常整洁，随时可用',
  noMatchingHint: '换个关键词试试，或按 Ctrl+K 跨全部空间全局搜索。',
  spaceCleanHint:
    '点击上方按钮一键保存当前打开的标签页，或直接从 Toby、OneTab、Chrome/Edge 书签秒级迁移。',
  importFromTobyBtn: '从 Toby / OneTab 导入',

  // CollectionCard
  toggleCollapse: '展开 / 折叠',
  openAll: '全部打开',
  openAllCurrentTitle: '在当前窗口打开所有标签页',
  openAllNewWindowTitle: '在新浏览器窗口中打开所有标签页',
  addLinkManualTitle: '手动添加链接',
  renameCollectionTitle: '重命名集合',
  moveToSpaceTitle: '移动到其他空间',
  moveToSpaceMenuHeader: '移动到空间',
  deleteCollectionTitle: '删除集合',
  titleOptionalPlaceholder: '标题（可选）',
  openTabTitle: '打开标签页',
  copyUrlTitle: '复制链接',
  removeFromCollectionTitle: '从集合中移除',
  invalidUrlProtocol: '仅支持 http:// 和 https:// 协议的链接。',
  invalidUrlFormat: '请输入有效的网址（例如 https://example.com）。',

  // QuickPopup
  openSidePanelTitle: '在浏览器侧边栏打开',
  openWorkbenchTitle: '打开完整工作台',
  currentWindow: '当前窗口',
  saveableTabCount: '{count} 个可保存标签',
  saveableTabCountPlural: '{count} 个可保存标签',
  popupColPlaceholder: '集合标题（可选，默认自动按时间命名）',
  saveAndClose: '保存并关闭',
  saveAndKeep: '保存并保留',
  duplicatesDetected: '检测到 {count} 个重复标签页',
  duplicatesDetectedPlural: '检测到 {count} 个重复标签页',
  cleanAction: '一键清理',
  cleanActionPro: '一键清理 (Pro)',
  recentCollections: '最近保存的集合',
  viewAllCount: '查看全部 ({count})',
  noSavedCollectionsPopup: '暂无已保存集合。保存当前窗口，或点击下方从 Toby / OneTab 导入。',
  tabsCount: '{count} 个标签',

  // CommandPalette
  cmdPlaceholder: '搜索并跳转到打开的标签页，或检索已保存集合...',
  cmdEmpty: '未找到与“{query}”匹配的打开或已保存标签页。',
  cmdBadgeOpen: '已打开',
  cmdBadgeSaved: '已保存',
  cmdFooterHint: '↑↓ 选择 · Enter 打开/跳转 · Esc 关闭',
  cmdResultsCount: '共 {count} 条结果',

  // ImportModal
  importModalTitle: '一键迁移与导入',
  importModalSubtitle:
    '摆脱订阅锁定 — 自动识别 Toby JSON、OneTab 文本、浏览器书签 HTML 与 TabVault 备份',
  importTobyTitle: 'Toby JSON',
  importTobyDesc: 'Toby → Account → Export JSON',
  importOneTabTitle: 'OneTab 文本',
  importOneTabDesc: 'OneTab → 导出 / 导入网址',
  importBookmarksTitle: '书签 HTML',
  importBookmarksDesc: 'Chrome / Edge / Firefox 导出',
  importIntoSpace: '导入目标空间：',
  chooseFileBtn: '选择文件 (.json / .txt / .html)',
  orPasteDirect: '或直接粘贴导出的文本内容：',
  tryTobySample: '填入 Toby 示例',
  tryOneTabSample: '填入 OneTab 示例',
  importTextareaPlaceholder:
    '粘贴 Toby JSON ({ "lists": [...] })、OneTab 网址列表 (https://... | 标题)、Chrome 书签 HTML 或 TabVault 备份 JSON...',
  importFooterPrivacy: '100% 免费且完全在浏览器本地解析，绝不上传任何数据。',
  importSubmitBtn: '导入到工作区',
  importReadFileError: '读取所选文件失败。',
  importGenericError: '导入失败，请检查内容格式。',

  // SnapshotsModal
  snapshotsModalTitle: '防崩溃会话快照',
  snapshotsModalSubtitle: '本地自动时光机备份，浏览器意外崩溃或误关窗口也不丢标签页',
  snapshotLabelPlaceholder: '可选备注（例如：系统重启前备份）',
  snapshotSavingBtn: '保存中...',
  snapshotTakeNowBtn: '立即拍快照',
  snapshotsEmpty: '暂无会话快照。点击“立即拍快照”即可备份当前所有浏览器窗口。',
  snapshotManualBadge: '手动',
  snapshotAutoBadge: '自动',
  snapshotMeta: '共 {tabs} 个标签页 · {windows} 个窗口',
  snapshotMetaPlural: '共 {tabs} 个标签页 · {windows} 个窗口',
  unlockHistoryPro: '解锁完整历史 (Pro)',
  restoreWindowBtn: '恢复窗口',
  saveAsCollectionTitle: '转为永久集合保存',
  deleteSnapshotTitle: '删除快照',
  moreTabsPill: '还有 +{count} 个',
  snapshotsFreeFooter:
    '免费版可查看最近 {limit} 次快照。一次性升级 Pro ($15) 即可解锁 20 次时光机历史。',
  goProLifetime: '升级 Pro 永久版',

  // SettingsModal
  settingsModalTitle: '偏好设置与数据导出',
  settingsModalSubtitle: '数据 100% 存储在本地浏览器，随时自由导出、零绑定',
  behaviorSafetyHeader: '行为与安全',
  languageSettingTitle: '界面语言',
  languageSettingDesc: '默认自动跟随浏览器语言，也可手动切换中文或英文',
  languageAuto: '自动（跟随浏览器）',
  languageEn: 'English',
  languageZh: '简体中文',
  ignorePinnedTitle: '保存窗口时忽略已固定（Pinned）标签页',
  ignorePinnedDesc: '执行“保存并关闭”时保留固定着的邮箱、日历或聊天标签',
  dedupeOnSaveTitle: '保存时自动去除重复网址',
  dedupeOnSaveDesc: '自动合并相同 URL，保持集合干净整洁',
  showBadgeTitle: '在扩展图标上显示打开标签数角标',
  showBadgeDesc: '实时展示当前窗口中打开的网页数量',
  autoSnapshotTitle: '自动崩溃恢复快照',
  autoSnapshotDesc: '每 {min} 分钟在后台静默备份当前打开的所有窗口到本地存储',
  minutesUnit: '{min} 分钟',
  exportHeader: '导出与本地备份',
  unlockAllFormats: '解锁全部格式 ($15)',
  exportJsonTitle: 'TabVault JSON',
  exportJsonDesc: '完整无损备份（永久免费）',
  exportMdTitle: 'Markdown (.md)',
  exportMdDesc: '适配 Obsidian 与 Notion',
  exportHtmlTitle: '书签 HTML',
  exportHtmlDesc: '兼容 Chrome / Edge 导入',
  exportOneTabTitle: 'OneTab 文本 (.txt)',
  exportOneTabDesc: '通用 URL | 标题 纯文本格式',
  settingsFooterVersion: 'TabVault v1.0.1 · Local-First Vault 系列',

  // ProModal
  closeProModalAria: '关闭 Pro 升级窗口',
  proBannerPill: '反订阅 · 一次买断永久有效',
  proOneTimePayment: '一次性买断',
  proComparePrice: '同类工具 $72+/年',
  proBannerSub: '告别 Toby 与 Workona 按月扣费，一次付费永久在本地解锁全部高级能力。',
  proPerk1: '无限工作空间与集合（解除免费版 3 空间上限）',
  proPerk2: '完整 20 节点崩溃恢复时光机快照历史',
  proPerk3: '跨浏览器窗口一键清理重复标签页',
  proPerk4: '导出为 Markdown（Obsidian/Notion）、书签 HTML 与 OneTab 文本',
  proPerk5: '100% 本地优先 · 一次买断终身使用，无任何隐藏续费',
  proActiveBannerTitle: 'TabVault Pro 永久版已激活',
  proReleasing: '释放席位中...',
  proDeactivateBtn: '停用 / 释放设备',
  proKeyLine: '许可证：{key}（{provider}）',
  proGetLifetimeCta: '通过 Creem 购买永久版 (${price})',
  proAlreadyHaveKey: '已有许可证密钥（License Key）？',
  proTestKeyBtn: '测试密钥：{key}',
  proKeyPlaceholderDemo: '输入许可证密钥（例如 {key}）',
  proKeyPlaceholderProd: '粘贴您收到的 Creem 许可证密钥',
  proChecking: '验证中...',
  proActivateBtn: '立即激活',

  // Toasts & Dynamic Messages
  toastLicenseRevoked: '您的 Pro 许可证已失效，已自动切换回免费版。',
  toastNoSaveableTabs: '当前窗口没有可保存的网页标签。',
  toastSavedAndClosed: '已保存 {count} 个标签页并关闭以释放内存！',
  toastSavedToCol: '已保存 {count} 个标签页到“{name}”。',
  toastSavedSingleTab: '已保存“{title}”到快捷收藏集合。',
  toastDedupeProOnly: '一键清理重复标签页为 Pro 永久版功能 ($15)。',
  toastNoDuplicates: '未检测到重复标签页，浏览器非常整洁！',
  toastClosedDuplicates: '已关闭 {count} 个重复标签页！',
  toastClosedDuplicatesPlural: '已关闭 {count} 个重复标签页！',
  toastOpenedCollection: '已从“{name}”打开 {count} 个标签页。',
  toastOpenedCollectionPlural: '已从“{name}”打开 {count} 个标签页。',
  toastOpenedCollectionNewWin: '已在新窗口从“{name}”打开 {count} 个标签页。',
  toastOpenedCollectionNewWinPlural: '已在新窗口从“{name}”打开 {count} 个标签页。',
  toastSpaceLimit: '免费版包含 {limit} 个空间，一次性升级 Pro ($15) 即可解锁无限空间。',
  toastSpaceCreated: '已创建空间“{name}”。',
  toastNeedOneSpace: '至少需要保留一个工作空间。',
  toastSpaceRemoved: '已删除空间，原集合已移至“{name}”。',
  toastImported: '已从 {source} 导入 {tabs} 个标签页（{cols} 个集合）！',
  toastNoTabsToSnapshot: '当前没有打开的标签页可拍快照。',
  toastSnapshotCaptured: '已保存包含 {count} 个标签页的快照。',
  toastSnapshotPromoted: '已将快照“{label}”保存为永久集合！',
  toastSnapshotRemoved: '快照已删除。',
  toastExported: '已导出为 {format} 文件。',
  toastEmptyColCreated: '已创建空集合，点击 + 可手动添加链接。',
  toastCollectionDeleted: '集合已删除。',
  toastCollectionMoved: '集合已移动。',
  toastLinkAdded: '链接已添加到集合。',
  toastLinkCopied: '链接已复制到剪贴板。',
  toastCopyFailed: '复制链接失败。',
  toastJumpedTo: '已跳转到“{title}”。',
  toastRestoredSnapshot: '已从“{label}”恢复 {count} 个标签页！',
  toastSettingsSaved: '设置已保存。',
  toastLanguageSwitched: '已切换界面语言为简体中文。',
  quickSavedBucketName: '快捷收藏',
  sessionDefaultPrefix: '会话',
  promotedFromSnapshot: '来自会话快照（{time}）',
};

export const TRANSLATIONS: Record<Locale, Record<TranslationKey, string>> = {
  en,
  zh,
};

export function detectBrowserLocale(): Locale {
  if (typeof navigator !== 'undefined' && typeof navigator.language === 'string') {
    if (navigator.language.toLowerCase().startsWith('zh')) {
      return 'zh';
    }
  }
  return 'en';
}

export function resolveLocale(pref: LanguagePref | undefined): Locale {
  if (pref === 'en' || pref === 'zh') return pref;
  return detectBrowserLocale();
}

export function translate(
  locale: Locale,
  key: TranslationKey,
  vars?: Record<string, string | number>
): string {
  const dict = TRANSLATIONS[locale] || TRANSLATIONS.en;
  let template: string = dict[key] ?? TRANSLATIONS.en[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      template = template.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return template;
}

export interface I18nContextValue {
  locale: Locale;
  languagePref: LanguagePref;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  toggleLocale: () => void;
}

export const I18nContext = createContext<I18nContextValue>({
  locale: 'en',
  languagePref: 'auto',
  t: (key, vars) => translate('en', key, vars),
  toggleLocale: () => {},
});

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
