// Builds the zip uploaded to the Chrome Web Store. No dependencies.
//
//   npm run package          -> dist/gogium-<version>.zip      (same as the repo)
//   npm run package:store    -> dist/gogium-<version>-store.zip
//
// The store build removes the broad host patterns used only by the "custom
// address" provider (any https site, localhost). Broad host access sends an
// extension to a longer, stricter review; the options page hides the custom
// provider automatically when those patterns are missing.
//
// Only runtime files are packed: manifest.json, icons/ and src/. Dev pages,
// tests, docs and scripts never ship (dev/test-page.html loads a library from
// a CDN, which would look like remote code to a reviewer).
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateRawSync } from 'node:zlib';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const STORE = process.argv.includes('--store');
const INCLUDE = ['icons', 'src'];
const STORE_DROPPED_PATTERNS = ['https://*/*', 'http://localhost/*', 'http://127.0.0.1/*'];

/** @param {string} dir @returns {string[]} */
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

/** @returns {Buffer} manifest bytes for this build */
function buildManifest() {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.json'), 'utf8'));
  if (STORE) {
    manifest.optional_host_permissions = manifest.optional_host_permissions.filter(
      (pattern) => !STORE_DROPPED_PATTERNS.includes(pattern),
    );
  }
  return Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
}

/**
 * Minimal zip writer (deflate, no zip64): enough for a few hundred small files.
 * @param {{ name: string, data: Buffer }[]} files
 */
function zip(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  // Fixed timestamp keeps the zip byte-identical for the same input.
  const dosTime = 0;
  const dosDate = ((2026 - 1980) << 9) | (1 << 5) | 1;

  for (const { name, data } of files) {
    const nameBytes = Buffer.from(name, 'utf8');
    const compressed = deflateRawSync(data, { level: 9 });
    const crc = crc32(data);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4); // version needed
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(8, 8); // deflate
    local.writeUInt16LE(dosTime, 10);
    local.writeUInt16LE(dosDate, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    local.writeUInt16LE(0, 28);
    locals.push(local, nameBytes, compressed);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4); // version made by
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(dosTime, 12);
    central.writeUInt16LE(dosDate, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBytes.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, nameBytes);

    offset += local.length + nameBytes.length + compressed.length;
  }

  const centralSize = centrals.reduce((sum, part) => sum + part.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, ...centrals, end]);
}

const files = [
  { name: 'manifest.json', data: buildManifest() },
  ...INCLUDE.flatMap((dir) => walk(join(ROOT, dir)))
    .map((path) => relative(ROOT, path).split(sep).join('/'))
    .sort()
    .map((name) => ({ name, data: readFileSync(join(ROOT, name)) })),
];

const { version } = JSON.parse(readFileSync(join(ROOT, 'manifest.json'), 'utf8'));
const outDir = join(ROOT, 'dist');
mkdirSync(outDir, { recursive: true });
const outFile = join(outDir, `gogium-${version}${STORE ? '-store' : ''}.zip`);
const archive = zip(files);
writeFileSync(outFile, archive);
console.log(`✓ ${relative(ROOT, outFile)}: ${files.length} files, ${(archive.length / 1024).toFixed(1)} KB${STORE ? ' (store build)' : ''}`);
