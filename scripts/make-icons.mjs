// Generates the extension icons (PNG) with no dependencies:
// a rounded square with a white four-point sparkle. Run: npm run icons
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const OUT_DIR = fileURLToPath(new URL('../icons/', import.meta.url));
const SIZES = [16, 32, 48, 128];
const BACKGROUND = [91, 75, 213];
const FOREGROUND = [255, 255, 255];
const SUPERSAMPLE = 4;

/** Four-point star: |x|^p + |y|^p <= 1 with p < 1 gives concave sides. */
function inStar(x, y, cx, cy, r) {
  const p = 0.55;
  const dx = Math.abs(x - cx) / r;
  const dy = Math.abs(y - cy) / r;
  return dx ** p + dy ** p <= 1;
}

function inRoundedSquare(x, y, size, radius) {
  const cx = Math.min(Math.max(x, radius), size - radius);
  const cy = Math.min(Math.max(y, radius), size - radius);
  return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2;
}

/** Returns [coverage of background, coverage of sparkle] at a pixel. */
function sample(px, py, size) {
  let bg = 0;
  let fg = 0;
  for (let sy = 0; sy < SUPERSAMPLE; sy += 1) {
    for (let sx = 0; sx < SUPERSAMPLE; sx += 1) {
      const x = px + (sx + 0.5) / SUPERSAMPLE;
      const y = py + (sy + 0.5) / SUPERSAMPLE;
      if (!inRoundedSquare(x, y, size, size * 0.22)) continue;
      bg += 1;
      const big = inStar(x, y, size * 0.46, size * 0.54, size * 0.34);
      const small = inStar(x, y, size * 0.74, size * 0.26, size * 0.13);
      if (big || small) fg += 1;
    }
  }
  const total = SUPERSAMPLE * SUPERSAMPLE;
  return [bg / total, fg / total];
}

function crc32(buffer) {
  let crc = ~0;
  for (const byte of buffer) {
    crc ^= byte;
    for (let k = 0; k < 8; k += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}

function renderPng(size) {
  const rows = [];
  for (let y = 0; y < size; y += 1) {
    const row = Buffer.alloc(1 + size * 4);
    for (let x = 0; x < size; x += 1) {
      const [bg, fg] = sample(x, y, size);
      const mix = bg > 0 ? fg / bg : 0;
      const offset = 1 + x * 4;
      for (let c = 0; c < 3; c += 1) {
        row[offset + c] = Math.round(BACKGROUND[c] * (1 - mix) + FOREGROUND[c] * mix);
      }
      row[offset + 3] = Math.round(bg * 255);
    }
    rows.push(row);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync(OUT_DIR, { recursive: true });
for (const size of SIZES) {
  writeFileSync(join(OUT_DIR, `icon-${size}.png`), renderPng(size));
  console.log(`icons/icon-${size}.png`);
}
