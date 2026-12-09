// Development only: renders the Chrome Web Store screenshots (1280x800 PNG) with
// headless Chrome. It drives the real extension UI over the DevTools protocol, so
// the images show the actual panel, not a mock-up.
//
//   npm run serve                      (in another terminal, port 5173)
//   node dev/make-store-shots.mjs
//
// Output: store/screenshots/*.png. Needs Node 22+ (built-in WebSocket) and Chrome or Edge.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const OUT = join(ROOT, 'store', 'screenshots');
const BASE = process.env.SHOT_BASE ?? 'http://localhost:5173';
const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
];
const CHROME = process.env.CHROME_PATH ?? BROWSERS.find((path) => existsSync(path));
if (!CHROME) throw new Error('Chrome or Edge not found; set CHROME_PATH.');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Each shot: page to open, and what to click inside the extension panel. */
const SHOTS = [
  { file: '1-goi-y-dam-cuoi.png', url: '/dev/store-shots.html?scene=wedding', panel: true },
  { file: '2-giao-dien-toi.png', url: '/dev/store-shots.html?scene=wedding&dark=1', panel: true },
  { file: '3-chia-buon.png', url: '/dev/store-shots.html?scene=condolence', panel: true },
  { file: '4-tuy-chinh.png', url: '/dev/store-shots.html?scene=wedding', panel: true, then: [[625, 313]] }, // "Tùy chỉnh" tab
  { file: '5-trang-cai-dat.png', url: '/dev/options-preview.html#start', hash: 'templates', panel: false, light: true },
];

const profile = join(tmpdir(), `gogium-shots-${Date.now()}`);
const port = 9333;
const proc = spawn(
  CHROME,
  [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1', '--no-first-run', 'about:blank'],
  { stdio: 'ignore' },
);

async function connect() {
  for (let i = 0; i < 50; i += 1) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = targets.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      /* browser still starting */
    }
    await sleep(200);
  }
  throw new Error('Could not reach the browser');
}

const ws = new WebSocket(await connect());
await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));
let nextId = 0;
const pending = new Map();
ws.addEventListener('message', ({ data }) => {
  const message = JSON.parse(data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  }
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    nextId += 1;
    pending.set(nextId, { resolve, reject });
    ws.send(JSON.stringify({ id: nextId, method, params }));
  });
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result.value;

async function click(x, y) {
  const base = { x, y, button: 'left', clickCount: 1 };
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await send('Input.dispatchMouseEvent', { ...base, type: 'mousePressed' });
  await send('Input.dispatchMouseEvent', { ...base, type: 'mouseReleased' });
}

try {
  mkdirSync(OUT, { recursive: true });
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  for (const shot of SHOTS) {
    await send('Page.navigate', { url: BASE + shot.url });
    await sleep(1500);
    if (shot.light) {
      await evaluate(`localStorage.setItem('gogium-color-mode', 'light')`);
      await send('Page.reload');
      await sleep(1500);
      // Tick the consent box (the page is dimmed until then), then show the real page.
      await evaluate(`(() => { const box = document.getElementById('consent-checkbox'); box.checked = true; box.dispatchEvent(new Event('change')); location.hash = '${shot.hash}'; })()`);
      await sleep(800);
    }
    if (shot.panel) {
      const box = await evaluate(`(() => { const r = document.getElementById('box').getBoundingClientRect(); return { x: r.right, y: r.top, cy: r.top + r.height / 2 }; })()`);
      await click(box.x - 60, box.cy);
      await sleep(500);
      await click(box.x - 13, box.y - 20); // the ✨ button sits just above the box's right edge
      await sleep(2000); // panel opens, fake AI answers after ~600 ms
      for (const [x, y] of shot.then ?? []) {
        await click(x, y);
        await sleep(800);
      }
    }
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(OUT, shot.file), Buffer.from(data, 'base64'));
    console.log('✓', shot.file);
  }
} finally {
  ws.close();
  proc.kill();
  await sleep(500);
  rmSync(profile, { recursive: true, force: true });
}
