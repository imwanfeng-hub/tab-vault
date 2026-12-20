import type { LiveTab, SessionSnapshot, VaultData } from '../types/vault';

const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();

export const INITIAL_MOCK_VAULT: VaultData = {
  spaces: [
    {
      id: 'space_work',
      name: 'Product & Build',
      icon: '🚀',
      color: 'emerald',
      createdAt: hoursAgo(72),
    },
    {
      id: 'space_research',
      name: 'AI & Research',
      icon: '🧠',
      color: 'cyan',
      createdAt: hoursAgo(48),
    },
    {
      id: 'space_reading',
      name: 'Read Later',
      icon: '📚',
      color: 'amber',
      createdAt: hoursAgo(24),
    },
  ],
  collections: [
    {
      id: 'col_launch',
      spaceId: 'space_work',
      name: 'Chrome & Edge Store Launch',
      description: 'Store console dashboards, payment docs, and launch checklists',
      createdAt: hoursAgo(30),
      updatedAt: hoursAgo(2),
      tabs: [
        {
          id: 'tab_1',
          title: 'Chrome Web Store Developer Dashboard',
          url: 'https://chrome.google.com/webstore/devconsole',
          savedAt: hoursAgo(30),
        },
        {
          id: 'tab_2',
          title: 'Microsoft Edge Add-ons Partner Center',
          url: 'https://partner.microsoft.com/en-us/dashboard/microsoftedge',
          savedAt: hoursAgo(28),
        },
        {
          id: 'tab_3',
          title: 'Creem — Merchant of Record Docs & License API',
          url: 'https://docs.creem.io',
          savedAt: hoursAgo(24),
        },
        {
          id: 'tab_4',
          title: 'Manifest V3 Migration & Side Panel API Reference',
          url: 'https://developer.chrome.com/docs/extensions/reference/api/sidePanel',
          savedAt: hoursAgo(10),
        },
      ],
    },
    {
      id: 'col_design',
      spaceId: 'space_work',
      name: 'Design Inspiration & UI Systems',
      description: 'Clean dark-mode interfaces and Tailwind component references',
      createdAt: hoursAgo(18),
      updatedAt: hoursAgo(5),
      tabs: [
        {
          id: 'tab_5',
          title: 'Linear — Purpose-built for modern product development',
          url: 'https://linear.app',
          savedAt: hoursAgo(18),
        },
        {
          id: 'tab_6',
          title: 'Raycast — Your shortcut to everything',
          url: 'https://www.raycast.com',
          savedAt: hoursAgo(18),
        },
        {
          id: 'tab_7',
          title: 'Lucide Icons — Crisp open-source icon library',
          url: 'https://lucide.dev/icons',
          savedAt: hoursAgo(15),
        },
      ],
    },
    {
      id: 'col_ai',
      spaceId: 'space_research',
      name: 'Daily AI Workbench',
      description: 'Models, API docs, and local-first tools',
      createdAt: hoursAgo(14),
      updatedAt: hoursAgo(1),
      tabs: [
        {
          id: 'tab_8',
          title: 'Claude — Anthropic Workspace',
          url: 'https://claude.ai',
          savedAt: hoursAgo(14),
        },
        {
          id: 'tab_9',
          title: 'ChatGPT — OpenAI',
          url: 'https://chatgpt.com',
          savedAt: hoursAgo(14),
        },
        {
          id: 'tab_10',
          title: 'Google AI Studio — Gemini Developer Console',
          url: 'https://aistudio.google.com',
          savedAt: hoursAgo(8),
        },
      ],
    },
    {
      id: 'col_articles',
      spaceId: 'space_reading',
      name: 'Weekend Deep Reads',
      createdAt: hoursAgo(9),
      updatedAt: hoursAgo(3),
      tabs: [
        {
          id: 'tab_11',
          title: 'Local-First Software: You Own Your Data, in spite of the Cloud',
          url: 'https://www.inkandswitch.com/local-first/',
          savedAt: hoursAgo(9),
        },
        {
          id: 'tab_12',
          title: 'Indie Hackers — Profitable Micro-SaaS Case Studies',
          url: 'https://www.indiehackers.com',
          savedAt: hoursAgo(6),
        },
      ],
    },
  ],
};

export const INITIAL_MOCK_LIVE_TABS: LiveTab[] = [
  {
    id: 101,
    windowId: 1,
    title: 'GitHub — tab-vault/releases',
    url: 'https://github.com/trending',
    active: true,
    pinned: false,
  },
  {
    id: 102,
    windowId: 1,
    title: 'Tailwind CSS v3 Documentation',
    url: 'https://tailwindcss.com/docs',
    active: false,
    pinned: false,
  },
  {
    id: 103,
    windowId: 1,
    title: 'Reddit r/chrome_extensions — Toby Pricing Discussion',
    url: 'https://www.reddit.com/r/chrome_extensions/',
    active: false,
    pinned: false,
  },
  {
    id: 104,
    windowId: 1,
    title: 'Tailwind CSS v3 Documentation (Duplicate)',
    url: 'https://tailwindcss.com/docs',
    active: false,
    pinned: false,
  },
  {
    id: 105,
    windowId: 1,
    title: 'Hacker News',
    url: 'https://news.ycombinator.com',
    active: false,
    pinned: false,
  },
  {
    id: 106,
    windowId: 1,
    title: 'Gmail — Inbox (Pinned)',
    url: 'https://mail.google.com',
    active: false,
    pinned: true,
  },
];

export const INITIAL_MOCK_SNAPSHOTS: SessionSnapshot[] = [
  {
    id: 'snap_demo_1',
    label: 'Auto Snapshot · 15 mins ago',
    trigger: 'auto',
    createdAt: hoursAgo(0.25),
    windowCount: 1,
    tabCount: 5,
    tabs: INITIAL_MOCK_LIVE_TABS.slice(0, 5).map((t) => ({
      id: `st_${t.id}`,
      title: t.title,
      url: t.url,
      favIconUrl: t.favIconUrl,
      pinned: t.pinned,
      windowIndex: 1,
      savedAt: hoursAgo(0.25),
    })),
  },
  {
    id: 'snap_demo_2',
    label: 'Auto Snapshot · 2 hours ago',
    trigger: 'auto',
    createdAt: hoursAgo(2),
    windowCount: 2,
    tabCount: 4,
    tabs: [
      {
        id: 'st_old_1',
        title: 'Product Hunt — Launch Guide',
        url: 'https://www.producthunt.com/launch',
        savedAt: hoursAgo(2),
        windowIndex: 1,
      },
      {
        id: 'st_old_2',
        title: 'Vite 6 Release Notes',
        url: 'https://vite.dev/blog/announcing-vite6',
        savedAt: hoursAgo(2),
        windowIndex: 1,
      },
      {
        id: 'st_old_3',
        title: 'Cloudflare Pages Docs',
        url: 'https://developers.cloudflare.com/pages/',
        savedAt: hoursAgo(2),
        windowIndex: 2,
      },
      {
        id: 'st_old_4',
        title: 'X-Vault Local Bookmarks',
        url: 'https://x.com/i/bookmarks',
        savedAt: hoursAgo(2),
        windowIndex: 2,
      },
    ],
  },
  {
    id: 'snap_demo_3',
    label: 'Manual Snapshot · Yesterday Evening',
    trigger: 'manual',
    createdAt: hoursAgo(20),
    windowCount: 1,
    tabCount: 3,
    tabs: [
      {
        id: 'st_old_5',
        title: 'MDN Web Docs — IndexedDB',
        url: 'https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API',
        savedAt: hoursAgo(20),
        windowIndex: 1,
      },
      {
        id: 'st_old_6',
        title: 'React 18 Reference',
        url: 'https://react.dev/reference/react',
        savedAt: hoursAgo(20),
        windowIndex: 1,
      },
      {
        id: 'st_old_7',
        title: 'Chrome Extensions Publishing Best Practices',
        url: 'https://developer.chrome.com/docs/webstore/best-practices',
        savedAt: hoursAgo(20),
        windowIndex: 1,
      },
    ],
  },
];
