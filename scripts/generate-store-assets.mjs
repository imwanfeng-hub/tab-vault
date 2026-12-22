import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const outDir = path.join(rootDir, 'store-assets');

fs.mkdirSync(outDir, { recursive: true });

// Remove obsolete abstract wireframe screenshot if present
const legacyWireframe = path.join(outDir, 'screenshot-1280x800.png');
if (fs.existsSync(legacyWireframe)) {
  fs.unlinkSync(legacyWireframe);
}

// ---------------------------------------------------------------------------
// 1. Pure-Node PNG RGBA -> 24-bit RGB (colorType=2) converter
//    Chrome Web Store rejects 32-bit RGBA screenshots/promo tiles with alpha.
// ---------------------------------------------------------------------------
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function inspectPng(buf) {
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
    bitDepth: buf[24],
    colorType: buf[25],
  };
}

function ensure24BitRgbPng(pngBuf, bg = [9, 9, 11]) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!pngBuf.subarray(0, 8).equals(sig)) {
    throw new Error('Invalid PNG signature');
  }

  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatParts = [];

  let offset = 8;
  while (offset < pngBuf.length) {
    const length = pngBuf.readUInt32BE(offset);
    const type = pngBuf.subarray(offset + 4, offset + 8).toString('ascii');
    const data = pngBuf.subarray(offset + 8, offset + 8 + length);
    offset += 12 + length;

    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idatParts.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }

  if (bitDepth !== 8) {
    throw new Error(`Unsupported PNG bitDepth: ${bitDepth}`);
  }
  if (colorType === 2) {
    return pngBuf; // Already 24-bit RGB
  }
  if (colorType !== 6) {
    throw new Error(`Unsupported PNG colorType: ${colorType}`);
  }

  const inflated = zlib.inflateSync(Buffer.concat(idatParts));
  const bpp = 4;
  const strideIn = width * bpp;
  const decoded = Buffer.alloc(height * strideIn);

  for (let y = 0; y < height; y++) {
    const filter = inflated[y * (strideIn + 1)];
    const srcRow = y * (strideIn + 1) + 1;
    const dstRow = y * strideIn;

    for (let i = 0; i < strideIn; i++) {
      const raw = inflated[srcRow + i];
      const a = i >= bpp ? decoded[dstRow + i - bpp] : 0;
      const b = y > 0 ? decoded[dstRow - strideIn + i] : 0;
      const c = y > 0 && i >= bpp ? decoded[dstRow - strideIn + i - bpp] : 0;

      let val = raw;
      if (filter === 1) val = (raw + a) & 0xff;
      else if (filter === 2) val = (raw + b) & 0xff;
      else if (filter === 3) val = (raw + ((a + b) >>> 1)) & 0xff;
      else if (filter === 4) val = (raw + paethPredictor(a, b, c)) & 0xff;
      decoded[dstRow + i] = val;
    }
  }

  const rgbStride = width * 3;
  const outRaw = Buffer.alloc((rgbStride + 1) * height);
  const [bgR, bgG, bgB] = bg;

  for (let y = 0; y < height; y++) {
    const outRow = y * (rgbStride + 1);
    outRaw[outRow] = 0; // Filter None
    const inRow = y * strideIn;
    for (let x = 0; x < width; x++) {
      const i = inRow + x * 4;
      const o = outRow + 1 + x * 3;
      const a = decoded[i + 3];
      if (a === 255) {
        outRaw[o] = decoded[i];
        outRaw[o + 1] = decoded[i + 1];
        outRaw[o + 2] = decoded[i + 2];
      } else {
        const alpha = a / 255;
        const inv = 1 - alpha;
        outRaw[o] = Math.round(decoded[i] * alpha + bgR * inv);
        outRaw[o + 1] = Math.round(decoded[i + 1] * alpha + bgG * inv);
        outRaw[o + 2] = Math.round(decoded[i + 2] * alpha + bgB * inv);
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2; // 24-bit RGB (no alpha)
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(outRaw, { level: 6 });
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// 2. Find local Chromium / Chrome / Edge binary
// ---------------------------------------------------------------------------
function findBrowserExecutable() {
  const candidates =
    process.platform === 'win32'
      ? [
          'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
          path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
          'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
          'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
        ]
      : process.platform === 'darwin'
      ? [
          '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
          '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
        ]
      : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];

  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }
  throw new Error('Could not find Chrome or Edge executable for real UI screenshot capture.');
}

// ---------------------------------------------------------------------------
// 3. Minimal Chrome DevTools Protocol (CDP) client over Node native WebSocket
// ---------------------------------------------------------------------------
class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.nextId = 1;
    this.pending = new Map();
    this.ws = null;
  }

  async connect() {
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.addEventListener('open', () => resolve());
      ws.addEventListener('error', (err) => reject(err));
      ws.addEventListener('message', (evt) => {
        const msg = JSON.parse(String(evt.data));
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve: res, reject: rej } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)));
          else res(msg.result);
        }
      });
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
    }
  }
}

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------------------
// 4. Local HTTP static server serving dist/ + dynamic showcase/promo pages
// ---------------------------------------------------------------------------
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
};

const virtualPages = new Map();

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      const pathname = decodeURIComponent(reqUrl.pathname);

      if (virtualPages.has(pathname)) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(virtualPages.get(pathname));
        return;
      }

      const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const fullPath = path.join(distDir, relPath);
      if (!fullPath.startsWith(distDir) || !fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }

      const ext = path.extname(fullPath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(fullPath).pipe(res);
    });

    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

// ---------------------------------------------------------------------------
// 5. Capture helper
// ---------------------------------------------------------------------------
async function launchHeadlessChrome(chromePath, userDataDir) {
  const debugPort = 19222 + Math.floor(Math.random() * 1000);
  const child = spawn(
    chromePath,
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--hide-scrollbars',
      '--lang=en-US',
      `--remote-debugging-port=${debugPort}`,
      `--user-data-dir=${userDataDir}`,
      '--window-size=1280,800',
      'about:blank',
    ],
    { stdio: 'ignore' }
  );

  // Wait for DevTools endpoint
  let targetWsUrl = null;
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
      if (res.ok) {
        const targets = await res.json();
        const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
        if (page) {
          targetWsUrl = page.webSocketDebuggerUrl;
          break;
        }
      }
    } catch {
      // retry
    }
    await delay(150);
  }

  if (!targetWsUrl) {
    child.kill('SIGKILL');
    throw new Error('Failed to connect to headless Chrome DevTools endpoint.');
  }

  const cdp = new CdpClient(targetWsUrl);
  await cdp.connect();
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');

  return { child, cdp };
}

async function setViewport(cdp, width, height) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
}

async function navigateAndWait(cdp, url, waitMs = 600) {
  await cdp.send('Page.navigate', { url });
  await delay(waitMs);
  await cdp.send('Runtime.evaluate', {
    expression: `new Promise(r => {
      if (document.readyState === 'complete') requestAnimationFrame(() => requestAnimationFrame(r));
      else window.addEventListener('load', () => requestAnimationFrame(() => requestAnimationFrame(r)), { once: true });
    })`,
    awaitPromise: true,
  });
}

async function capturePng(cdp, width, height) {
  await setViewport(cdp, width, height);
  await delay(120);
  const { data } = await cdp.send('Page.captureScreenshot', {
    format: 'png',
    clip: { x: 0, y: 0, width, height, scale: 1 },
  });
  return ensure24BitRgbPng(Buffer.from(data, 'base64'));
}

function saveAsset(name, pngBuf) {
  const target = path.join(outDir, name);
  fs.writeFileSync(target, pngBuf);
  const meta = inspectPng(pngBuf);
  console.log(
    `[store-assets] Saved store-assets/${name} (${meta.width}x${meta.height}, colorType=${meta.colorType}, ${(pngBuf.length / 1024).toFixed(1)} KB)`
  );
}

// ---------------------------------------------------------------------------
// 6. Main capture pipeline
// ---------------------------------------------------------------------------
async function main() {
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error('dist/index.html not found. Run "npm run build" first.');
  }

  const chromePath = findBrowserExecutable();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tabvault-capture-'));
  const { server, baseUrl } = await startStaticServer();
  const { child, cdp } = await launchHeadlessChrome(chromePath, userDataDir);

  try {
    // Seed English locale preference so Chrome Web Store screenshots consistently match English listing copy
    await navigateAndWait(cdp, `${baseUrl}/index.html`, 700);
    await cdp.send('Runtime.evaluate', {
      expression: `(() => {
        localStorage.setItem('tabvault_settings_v1', JSON.stringify({
          autoSnapshotEnabled: true,
          snapshotIntervalMin: 15,
          showBadgeCount: true,
          ignorePinnedOnSave: true,
          dedupeOnSave: true,
          themeAccent: 'emerald',
          language: 'en'
        }));
      })()`,
    });

    // Helper: hide web-preview-only chrome (not present inside the real installed Chrome extension)
    const hideWebPreviewChrome = `(() => {
      // Hide web preview mode switcher pills in Workbench topbar
      document.querySelectorAll('button').forEach((btn) => {
        const title = (btn.getAttribute('title') || '').trim();
        if (title === 'Workbench' || title === 'Side Panel' || title === 'Popup') {
          const group = btn.parentElement;
          if (group && group.className.includes('bg-zinc-900')) {
            group.style.display = 'none';
          }
        }
      });
      // Hide ONLY the leaf "Web Preview Mode" banner in Popup mode (never ancestor wrappers)
      document.querySelectorAll('div').forEach((el) => {
        if (!el.querySelector('div') && el.textContent && el.textContent.includes('Web Preview Mode:')) {
          el.style.display = 'none';
        }
      });
    })()`;

    // 1) Screenshot 1: Real Full Workbench (1280x800)
    await setViewport(cdp, 1280, 800);
    await navigateAndWait(cdp, `${baseUrl}/index.html?mode=dashboard`, 900);
    await cdp.send('Runtime.evaluate', { expression: hideWebPreviewChrome });
    await delay(150);
    const workbenchPng = await capturePng(cdp, 1280, 800);
    saveAsset('screenshot-1-workbench.png', workbenchPng);

    // 2) Screenshot 3: Real Command Palette (Ctrl+K) on Workbench (1280x800)
    await cdp.send('Runtime.evaluate', {
      expression: `(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
      })()`,
    });
    await delay(300);
    const cmdPalettePng = await capturePng(cdp, 1280, 800);
    saveAsset('screenshot-3-command-palette.png', cmdPalettePng);

    // Close Command Palette
    await cdp.send('Runtime.evaluate', {
      expression: `window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))`,
    });
    await delay(200);

    // 3) Screenshot 4: Real Crash-Proof Session Snapshots modal (1280x800)
    await cdp.send('Runtime.evaluate', {
      expression: `(() => {
        const btn = Array.from(document.querySelectorAll('button')).find((b) =>
          (b.textContent || '').includes('Crash Snapshots')
        );
        if (btn) btn.click();
      })()`,
    });
    await delay(350);
    const snapshotsPng = await capturePng(cdp, 1280, 800);
    saveAsset('screenshot-4-snapshots.png', snapshotsPng);

    // 4) Screenshot 5: Real Import & Local Migration modal (1280x800)
    await navigateAndWait(cdp, `${baseUrl}/index.html?mode=dashboard`, 800);
    await cdp.send('Runtime.evaluate', { expression: hideWebPreviewChrome });
    await cdp.send('Runtime.evaluate', {
      expression: `(() => {
        const btn = Array.from(document.querySelectorAll('button')).find((b) =>
          (b.textContent || '').includes('Import Toby / OneTab')
        );
        if (btn) btn.click();
      })()`,
    });
    await delay(350);
    const importPng = await capturePng(cdp, 1280, 800);
    saveAsset('screenshot-5-import.png', importPng);

    // 5) Capture real Popup (390x560) & real Side Panel (420x560) to compose Screenshot 2 (1280x800)
    await setViewport(cdp, 390, 560);
    await navigateAndWait(cdp, `${baseUrl}/index.html?mode=popup`, 800);
    await cdp.send('Runtime.evaluate', { expression: hideWebPreviewChrome });
    await delay(150);
    const popupPng = await capturePng(cdp, 390, 560);

    await setViewport(cdp, 420, 560);
    await navigateAndWait(cdp, `${baseUrl}/index.html?mode=sidepanel`, 800);
    await cdp.send('Runtime.evaluate', { expression: hideWebPreviewChrome });
    await delay(150);
    const sidePanelPng = await capturePng(cdp, 420, 560);

    const icon128DataUrl = `data:image/png;base64,${fs
      .readFileSync(path.join(distDir, 'icons', 'icon128.png'))
      .toString('base64')}`;
    const workbenchDataUrl = `data:image/png;base64,${workbenchPng.toString('base64')}`;
    const popupDataUrl = `data:image/png;base64,${popupPng.toString('base64')}`;
    const sidePanelDataUrl = `data:image/png;base64,${sidePanelPng.toString('base64')}`;

    // Compose Screenshot 2: Toolbar Popup + Native Browser Side Panel (1280x800)
    virtualPages.set(
      '/__showcase_popup_sidepanel.html',
      `<!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body {
              width: 1280px; height: 800px; overflow: hidden;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
              background:
                radial-gradient(circle at 20% 15%, rgba(16, 185, 129, 0.16), transparent 48%),
                radial-gradient(circle at 82% 20%, rgba(6, 182, 212, 0.14), transparent 45%),
                #09090b;
              color: #f4f4f5;
              display: flex; flex-direction: column; align-items: center; justify-content: center;
              padding: 34px 48px;
            }
            .header {
              text-align: center; margin-bottom: 24px;
            }
            .header h1 {
              font-size: 28px; font-weight: 800; letter-spacing: -0.02em; color: #ffffff;
            }
            .header p {
              margin-top: 6px; font-size: 14px; color: #a1a1aa;
            }
            .grid {
              display: flex; align-items: flex-start; justify-content: center; gap: 48px;
            }
            .col {
              display: flex; flex-direction: column; align-items: center; gap: 12px;
            }
            .pill {
              display: inline-flex; align-items: center; gap: 8px;
              padding: 5px 14px; border-radius: 999px;
              font-size: 12px; font-weight: 600;
              border: 1px solid rgba(255,255,255,0.1);
              background: rgba(24,24,27,0.85); color: #e4e4e7;
            }
            .dot-em { width: 8px; height: 8px; border-radius: 50%; background: #10b981; }
            .dot-cy { width: 8px; height: 8px; border-radius: 50%; background: #06b6d4; }
            .frame {
              border-radius: 16px; overflow: hidden;
              border: 1px solid rgba(16, 185, 129, 0.32);
              box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
              background: #09090b;
            }
            .frame img { display: block; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Toolbar Popup &amp; Native Browser Side Panel</h1>
            <p>Save windows in 1 click without replacing your New Tab page — 100% local storage</p>
          </div>
          <div class="grid">
            <div class="col">
              <div class="pill"><span class="dot-em"></span>Toolbar Popup — Quick Save &amp; Restore</div>
              <div class="frame"><img src="${popupDataUrl}" width="390" height="560" /></div>
            </div>
            <div class="col">
              <div class="pill"><span class="dot-cy"></span>Chrome Side Panel — Stay Beside Your Active Page</div>
              <div class="frame"><img src="${sidePanelDataUrl}" width="420" height="560" /></div>
            </div>
          </div>
        </body>
      </html>`
    );

    await setViewport(cdp, 1280, 800);
    await navigateAndWait(cdp, `${baseUrl}/__showcase_popup_sidepanel.html`, 400);
    const popupSidePanelPng = await capturePng(cdp, 1280, 800);
    saveAsset('screenshot-2-popup-sidepanel.png', popupSidePanelPng);

    // 6) Promo Small Tile (440x280) with real icon + title + real Workbench preview
    virtualPages.set(
      '/__promo_small.html',
      `<!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body {
              width: 440px; height: 280px; overflow: hidden;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
              background:
                radial-gradient(circle at 18% 12%, rgba(16, 185, 129, 0.25), transparent 55%),
                radial-gradient(circle at 85% 90%, rgba(6, 182, 212, 0.2), transparent 50%),
                #09090b;
              color: #ffffff;
              display: flex; flex-direction: column; justify-content: space-between;
              padding: 20px 22px 0 22px;
            }
            .top {
              display: flex; align-items: center; gap: 12px;
            }
            .logo {
              width: 44px; height: 44px; border-radius: 12px;
              box-shadow: 0 8px 20px rgba(16,185,129,0.28);
            }
            .title {
              font-size: 22px; font-weight: 800; letter-spacing: -0.02em; line-height: 1.1;
            }
            .sub {
              margin-top: 3px; font-size: 12px; color: #a1a1aa; font-weight: 500;
            }
            .preview-wrap {
              margin-top: 14px;
              border-radius: 10px 10px 0 0; overflow: hidden;
              border: 1px solid rgba(16, 185, 129, 0.4); border-bottom: none;
              box-shadow: 0 -6px 28px rgba(0, 0, 0, 0.55);
              height: 186px;
            }
            .preview-wrap img {
              width: 100%; height: auto; display: block;
            }
          </style>
        </head>
        <body>
          <div class="top">
            <img class="logo" src="${icon128DataUrl}" />
            <div>
              <div class="title">TabVault</div>
              <div class="sub">Local Tab &amp; Session Manager</div>
            </div>
          </div>
          <div class="preview-wrap">
            <img src="${workbenchDataUrl}" />
          </div>
        </body>
      </html>`
    );

    await setViewport(cdp, 440, 280);
    await navigateAndWait(cdp, `${baseUrl}/__promo_small.html`, 400);
    const promoSmallPng = await capturePng(cdp, 440, 280);
    saveAsset('promo-small-440x280.png', promoSmallPng);

    // 7) Promo Marquee Tile (1400x560) with real icon + clear value prop + real Workbench screenshot
    virtualPages.set(
      '/__promo_marquee.html',
      `<!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            * { box-sizing: border-box; margin: 0; padding: 0; }
            body {
              width: 1400px; height: 560px; overflow: hidden;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, sans-serif;
              background:
                radial-gradient(circle at 14% 20%, rgba(16, 185, 129, 0.24), transparent 46%),
                radial-gradient(circle at 75% 80%, rgba(6, 182, 212, 0.18), transparent 48%),
                #09090b;
              color: #ffffff;
              display: flex; align-items: center; justify-content: space-between;
              padding: 46px 56px;
              gap: 44px;
            }
            .left {
              width: 520px; flex-shrink: 0;
            }
            .brand {
              display: flex; align-items: center; gap: 16px;
            }
            .brand img {
              width: 64px; height: 64px; border-radius: 16px;
              box-shadow: 0 12px 28px rgba(16,185,129,0.28);
            }
            .brand-name {
              font-size: 38px; font-weight: 800; letter-spacing: -0.03em; line-height: 1.05;
            }
            .brand-tag {
              margin-top: 4px; font-size: 15px; font-weight: 600; color: #34d399;
            }
            .headline {
              margin-top: 24px; font-size: 26px; font-weight: 700; line-height: 1.3; color: #f4f4f5;
            }
            .desc {
              margin-top: 12px; font-size: 15px; line-height: 1.55; color: #a1a1aa;
            }
            .chips {
              margin-top: 22px; display: flex; flex-wrap: wrap; gap: 10px;
            }
            .chip {
              padding: 7px 14px; border-radius: 999px;
              font-size: 13px; font-weight: 600;
              background: rgba(24, 24, 27, 0.9);
              border: 1px solid rgba(16, 185, 129, 0.35);
              color: #d1fae5;
            }
            .right {
              flex: 1; display: flex; align-items: center; justify-content: flex-end;
            }
            .shot {
              width: 720px; border-radius: 16px; overflow: hidden;
              border: 1px solid rgba(16, 185, 129, 0.4);
              box-shadow: 0 28px 70px rgba(0, 0, 0, 0.72);
            }
            .shot img {
              width: 100%; height: auto; display: block;
            }
          </style>
        </head>
        <body>
          <div class="left">
            <div class="brand">
              <img src="${icon128DataUrl}" />
              <div>
                <div class="brand-name">TabVault</div>
                <div class="brand-tag">Local Tab &amp; Session Manager</div>
              </div>
            </div>
            <div class="headline">Organize tabs into local Spaces without hijacking your New Tab page.</div>
            <div class="desc">Save windows in 1 click, search open &amp; saved tabs with Ctrl+K, and recover sessions from automatic local snapshots.</div>
            <div class="chips">
              <span class="chip">Spaces &amp; Collections</span>
              <span class="chip">Crash-Proof Snapshots</span>
              <span class="chip">Ctrl+K Global Search</span>
              <span class="chip">100% Local &amp; Private</span>
            </div>
          </div>
          <div class="right">
            <div class="shot">
              <img src="${workbenchDataUrl}" />
            </div>
          </div>
        </body>
      </html>`
    );

    await setViewport(cdp, 1400, 560);
    await navigateAndWait(cdp, `${baseUrl}/__promo_marquee.html`, 400);
    const promoMarqueePng = await capturePng(cdp, 1400, 560);
    saveAsset('promo-marquee-1400x560.png', promoMarqueePng);
  } finally {
    cdp.close();
    child.kill('SIGKILL');
    server.close();
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // ignore temp cleanup errors on Windows
    }
  }
}

main().catch((err) => {
  console.error('[store-assets] Failed:', err);
  process.exit(1);
});
