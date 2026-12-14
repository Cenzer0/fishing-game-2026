// Dev-only: serve game/ and capture the 4 staged screenshots at 1280x720.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '../../node_modules/playwright-core/index.mjs';

const root = fileURLToPath(new URL('../game', import.meta.url));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = createServer(async (req, res) => {
  try {
    const path = normalize(join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    const body = await readFile(path.endsWith('/') ? join(path, 'index.html') : path);
    res.writeHead(200, { 'content-type': MIME[extname(path)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const browser = await chromium.launch({
  executablePath: process.env.CHROME || `${process.env.HOME}/.cache/ms-playwright/chromium-1187/chrome-linux/chrome`,
  args: ['--no-sandbox'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('request', (r) => { if (!r.url().startsWith(`http://127.0.0.1:${port}`)) errors.push(`external: ${r.url()}`); });

const seed = process.env.SEED || 'dawnlight-1';
const shots = [
  ['1-cover.jpg', 'cover'],
  ['2-bite.jpg', 'bite'],
  ['3-log-shop.jpg', 'log'],
  ['4-night-eel.jpg', 'dusk'],
];
for (const [name, shot] of shots) {
  await page.goto(`http://127.0.0.1:${port}/index.html?shot=${shot}&seed=${seed}`);
  await page.waitForTimeout(750);
  await page.screenshot({ path: new URL(`../screenshots/${name}`, import.meta.url).pathname, type: 'jpeg', quality: 87 });
  console.log('shot', name);
}
console.log('errors', JSON.stringify(errors));
await browser.close();
server.close();
