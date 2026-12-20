import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const SIZES = [16, 32, 48, 128];
const OUT_DIR = path.resolve(process.cwd(), 'public', 'icons');

fs.mkdirSync(OUT_DIR, { recursive: true });

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function blendPixel(buf, idx, r, g, b, a) {
  const alpha = clamp(a, 0, 1);
  const inv = 1 - alpha;
  buf[idx] = Math.round(r * alpha + buf[idx] * inv);
  buf[idx + 1] = Math.round(g * alpha + buf[idx + 1] * inv);
  buf[idx + 2] = Math.round(b * alpha + buf[idx + 2] * inv);
  buf[idx + 3] = Math.round(clamp(alpha + (buf[idx + 3] / 255) * inv, 0, 1) * 255);
}

function sdRoundedBox(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - hw + r;
  const dy = Math.abs(py - cy) - hh + r;
  const outside = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  const inside = Math.min(Math.max(dx, dy), 0);
  return outside + inside - r;
}

function renderIcon(size) {
  const buf = Buffer.alloc(size * size * 4, 0);
  const s = size;
  const cx = s / 2;
  const cy = s / 2;
  const radius = s * 0.24;
  const margin = s * 0.04;
  const half = s / 2 - margin;

  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const idx = (y * s + x) * 4;

      // 1. Deep obsidian-to-emerald tile background
      const dTile = sdRoundedBox(px, py, cx, cy, half, half, radius);
      if (dTile < 1.0) {
        const tileAlpha = clamp(0.5 - dTile, 0, 1);
        const grad = (px + py) / (2 * s);
        const bgR = 9 + grad * 10;
        const bgG = 19 + grad * 28;
        const bgB = 22 + grad * 24;
        blendPixel(buf, idx, bgR, bgG, bgB, tileAlpha);

        // Subtle emerald rim border
        if (Math.abs(dTile + s * 0.025) < s * 0.022) {
          blendPixel(buf, idx, 16, 185, 129, 0.35 * tileAlpha);
        }
      }

      // 2. Back stacked tab card (cyan-teal accent)
      const dBack = sdRoundedBox(px, py, cx, s * 0.31, s * 0.24, s * 0.08, s * 0.045);
      if (dBack < 0.8) {
        blendPixel(buf, idx, 6, 182, 212, clamp(0.5 - dBack, 0, 1) * 0.65);
      }

      // 3. Middle stacked tab card (bright emerald)
      const dMid = sdRoundedBox(px, py, cx, s * 0.44, s * 0.30, s * 0.10, s * 0.055);
      if (dMid < 0.8) {
        blendPixel(buf, idx, 16, 185, 129, clamp(0.5 - dMid, 0, 1) * 0.9);
      }

      // 4. Front primary vault card (crisp white-mint)
      const dFront = sdRoundedBox(px, py, cx, s * 0.63, s * 0.34, s * 0.16, s * 0.07);
      if (dFront < 0.8) {
        const fa = clamp(0.5 - dFront, 0, 1);
        blendPixel(buf, idx, 236, 253, 245, fa);
      }

      // 5. Vault lock pill notch inside front card
      const dNotch = sdRoundedBox(px, py, cx, s * 0.63, s * 0.11, s * 0.04, s * 0.035);
      if (dNotch < 0.8) {
        blendPixel(buf, idx, 6, 95, 70, clamp(0.5 - dNotch, 0, 1));
      }
    }
  }

  return encodePNG(s, s, buf);
}

for (const size of SIZES) {
  const png = renderIcon(size);
  const outPath = path.join(OUT_DIR, `icon${size}.png`);
  fs.writeFileSync(outPath, png);
  console.log(`[icons] Generated public/icons/icon${size}.png (${png.length} bytes)`);
}

// Generate 300x300 Store Logo required by Microsoft Edge Add-ons Partner Center
const STORE_DIR = path.resolve(process.cwd(), 'store-assets');
fs.mkdirSync(STORE_DIR, { recursive: true });
const logo300 = renderIcon(300);
fs.writeFileSync(path.join(STORE_DIR, 'logo-300x300.png'), logo300);
console.log(`[icons] Generated store-assets/logo-300x300.png (${logo300.length} bytes)`);
