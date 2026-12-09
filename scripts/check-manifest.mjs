// Static checks that replace a bundler's safety net:
//   1. every file the manifest references exists;
//   2. every relative import in src/ points at an existing file;
//   3. every module the content script loads is web-accessible;
//   4. no obvious secret is committed in source files.
// Run: npm run check
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.json'), 'utf8'));
const errors = [];

/** @param {string} dir @returns {string[]} */
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

const toPosix = (path) => relative(ROOT, path).split(sep).join('/');

// 1. Manifest references.
const referenced = [
  ...Object.values(manifest.icons ?? {}),
  ...Object.values(manifest.action?.default_icon ?? {}),
  manifest.options_ui?.page,
  manifest.background?.service_worker,
  ...(manifest.content_scripts ?? []).flatMap((cs) => cs.js ?? []),
].filter(Boolean);
for (const file of referenced) {
  if (!existsSync(join(ROOT, file))) errors.push(`manifest references missing file: ${file}`);
}

// 2. Relative imports.
const IMPORT_PATTERN = /(?:from\s+|import\s*\(\s*)['"](\.{1,2}\/[^'"]+)['"]/g;
const sourceFiles = walk(join(ROOT, 'src')).filter((f) => f.endsWith('.js'));
for (const file of sourceFiles) {
  const code = readFileSync(file, 'utf8');
  for (const [, spec] of code.matchAll(IMPORT_PATTERN)) {
    const target = resolve(dirname(file), spec);
    if (!existsSync(target)) errors.push(`${toPosix(file)}: import not found: ${spec}`);
  }
}

// 3. Web-accessible coverage for modules reachable from the content entry.
const patterns = (manifest.web_accessible_resources ?? []).flatMap((r) => r.resources);
const toRegex = (glob) => new RegExp(`^${glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')}$`);
const accessible = patterns.map(toRegex);
const seen = new Set();
const queue = [join(ROOT, 'src/content/main.js')];
while (queue.length > 0) {
  const file = queue.pop();
  if (seen.has(file) || !existsSync(file)) continue;
  seen.add(file);
  const path = toPosix(file);
  if (!accessible.some((re) => re.test(path))) errors.push(`content module not web-accessible: ${path}`);
  for (const [, spec] of readFileSync(file, 'utf8').matchAll(IMPORT_PATTERN)) queue.push(resolve(dirname(file), spec));
}

// 4. Secret patterns.
const SECRET_PATTERNS = [
  /AIza[0-9A-Za-z_-]{35}/, // Google API key
  /sk-[A-Za-z0-9_-]{20,}/, // OpenAI / DeepSeek style
  /sk-ant-[A-Za-z0-9_-]{20,}/, // Anthropic
  /gsk_[A-Za-z0-9]{20,}/, // Groq
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
];
const scanned = [...walk(join(ROOT, 'src')), ...walk(join(ROOT, 'scripts')), ...walk(join(ROOT, 'dev')), join(ROOT, 'manifest.json')];
for (const file of scanned.filter((f) => /\.(js|mjs|json|html)$/.test(f))) {
  const code = readFileSync(file, 'utf8');
  for (const pattern of SECRET_PATTERNS) {
    if (pattern.test(code) && !file.endsWith('check-manifest.mjs')) errors.push(`possible secret in ${toPosix(file)}`);
  }
}

if (errors.length > 0) {
  console.error(errors.map((e) => `✗ ${e}`).join('\n'));
  process.exit(1);
}
console.log(`✓ manifest, ${sourceFiles.length} modules, ${seen.size} content modules and secret scan OK`);
