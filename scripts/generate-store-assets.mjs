import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const outDir = path.join(rootDir, 'store-assets');

fs.mkdirSync(outDir, { recursive: true });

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

function encodePng(width, height, pixelFn) {
  // 24-bit RGB PNG (color type 2, zero alpha channel) required by Chrome Web Store
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 3 + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < width; x++) {
      const [r, g, b] = pixelFn(x, y, width, height);
      const idx = rowStart + 1 + x * 3;
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2; // RGB (24-bit, no alpha)
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 6 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function renderBanner(x, y, w, h) {
  const nx = x / w;
  const ny = y / h;

  const dx = nx - 0.5;
  const dy = ny - 0.35;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const glow = Math.max(0, 1 - dist * 1.65);

  // Obsidian canvas with emerald-cyan aurora
  let r = Math.round(9 + glow * 14);
  let g = Math.round(11 + glow * 88);
  let b = Math.round(15 + glow * 72);

  // Subtle architectural grid
  const gridStep = Math.max(24, Math.round(w / 24));
  if (x % gridStep === 0 || y % gridStep === 0) {
    r = Math.min(255, r + 6);
    g = Math.min(255, g + 12);
    b = Math.min(255, b + 10);
  }

  // Central stylized workspace UI mockup window
  const cardW = w * 0.54;
  const cardH = h * 0.58;
  const cx = (w - cardW) / 2;
  const cy = (h - cardH) / 2;

  if (x >= cx && x <= cx + cardW && y >= cy && y <= cy + cardH) {
    const border =
      x - cx < 2 || cx + cardW - x < 2 || y - cy < 2 || cy + cardH - y < 2;
    if (border) return [16, 185, 129, 255];

    const lx = (x - cx) / cardW;
    const ly = (y - cy) / cardH;

    // Sidebar region
    if (lx < 0.24) {
      if (lx > 0.04 && lx < 0.20) {
        if (ly > 0.14 && ly < 0.23) return [16, 185, 129, 255];
        if (ly > 0.30 && ly < 0.37) return [39, 39, 46, 255];
        if (ly > 0.43 && ly < 0.50) return [39, 39, 46, 255];
        if (ly > 0.56 && ly < 0.63) return [39, 39, 46, 255];
      }
      return [14, 15, 20, 255];
    }

    // Sidebar divider
    if (Math.abs(lx - 0.24) < 0.004) return [39, 39, 46, 255];

    // Main workspace tab cards grid (2x2)
    const inCol1 = lx > 0.30 && lx < 0.60;
    const inCol2 = lx > 0.64 && lx < 0.94;
    const inRow1 = ly > 0.20 && ly < 0.52;
    const inRow2 = ly > 0.58 && ly < 0.88;

    if ((inCol1 || inCol2) && (inRow1 || inRow2)) {
      // Accent bar inside each collection card
      const barY = inRow1 ? 0.26 : 0.64;
      const barLeft = inCol1 ? 0.33 : 0.67;
      if (ly > barY && ly < barY + 0.05 && lx > barLeft && lx < barLeft + 0.18) {
        return inCol1 && inRow1 ? [52, 211, 153, 255] : [34, 211, 238, 255];
      }
      return [24, 24, 30, 255];
    }

    // Top search bar pill
    if (lx > 0.30 && lx < 0.72 && ly > 0.06 && ly < 0.13) {
      return [28, 30, 38, 255];
    }

    return [17, 18, 23, 255];
  }

  return [r, g, b, 255];
}

const assets = [
  { name: 'promo-small-440x280.png', w: 440, h: 280 },
  { name: 'promo-marquee-1400x560.png', w: 1400, h: 560 },
  { name: 'screenshot-1280x800.png', w: 1280, h: 800 },
];

for (const item of assets) {
  const buf = encodePng(item.w, item.h, renderBanner);
  const target = path.join(outDir, item.name);
  fs.writeFileSync(target, buf);
  console.log(
    `[store-assets] Generated store-assets/${item.name} (${(buf.length / 1024).toFixed(1)} KB)`
  );
}
