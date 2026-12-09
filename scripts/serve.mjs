// Minimal static file server for the local test page. Development only.
// Listens on loopback, refuses paths outside the project and hidden files.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const HOST = process.env.HOST ?? '127.0.0.1';
const PORT = Number.parseInt(process.env.PORT ?? '5173', 10);

const MIME_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
});

/**
 * Maps a URL path to a file inside ROOT, or null when it is not allowed.
 * @param {string} urlPath
 */
function resolveSafePath(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (decoded.split('/').some((part) => part.startsWith('.'))) return null;
  const filePath = resolve(join(ROOT, decoded));
  return filePath === ROOT || filePath.startsWith(ROOT + sep) ? filePath : null;
}

const server = createServer(async (req, res) => {
  const send = (status, body, type = 'text/plain; charset=utf-8') => {
    res.writeHead(status, { 'Content-Type': type, 'X-Content-Type-Options': 'nosniff' });
    res.end(body);
  };

  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, 'Method not allowed');

  const { pathname } = new URL(req.url ?? '/', `http://${HOST}`);
  const filePath = resolveSafePath(pathname);
  if (!filePath) return send(403, 'Forbidden');

  try {
    const info = await stat(filePath);
    if (!info.isFile()) return send(404, 'Not found');
    const type = MIME_TYPES[extname(filePath)] ?? 'application/octet-stream';
    send(200, req.method === 'HEAD' ? undefined : await readFile(filePath), type);
  } catch {
    send(404, 'Not found');
  }
});

if (!Number.isInteger(PORT) || PORT <= 0 || PORT > 65535) {
  console.error(`Invalid PORT: ${process.env.PORT}`);
  process.exit(1);
}

server.listen(PORT, HOST, () => {
  console.log(`Serving ${ROOT}`);
  console.log(`Test page: http://${HOST}:${PORT}/dev/test-page.html`);
});
