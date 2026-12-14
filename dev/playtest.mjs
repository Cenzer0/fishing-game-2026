// Dev-only automated angler: plays real casts through keyboard input and reports
// whether the full loop (cast -> bite -> fight -> catch) actually lands fish.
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
await page.goto(`http://127.0.0.1:${port}/index.html?seed=playtest-7`);
await page.waitForTimeout(600);
await page.screenshot({ path: '/tmp/fishing-title.jpg', type: 'jpeg', quality: 85 });
const state = () => page.evaluate(() => {
  const g = window.dawnlightAngler();
  return { phase: g.phase, tension: g.tension, fishState: g.hooked?.state, catches: g.catches.length,
    coins: g.coins, stats: g.stats, dayT: g.dayT, species: g.hooked?.species.name };
});
await page.keyboard.press('Space'); // start the day
await page.mouse.move(980, 340);
const deadline = Date.now() + 150000;
let casts = 0;
while (Date.now() < deadline) {
  const s = await state();
  if (s.catches >= 3) break;
  if (s.phase === 'aim') {
    casts++;
    await page.keyboard.down('Space');
    await page.waitForTimeout(720);
    await page.keyboard.up('Space');
  } else if (s.phase === 'bite') {
    await page.keyboard.press('Space');
  } else if (s.phase === 'fight') {
    if (s.fishState !== 'surge' && s.tension < 80) await page.keyboard.down('Space');
    else await page.keyboard.up('Space');
    await page.waitForTimeout(90);
  } else {
    await page.waitForTimeout(160);
  }
}
await page.keyboard.up('Space');
const end = await state();
console.log('playtest', JSON.stringify({ ...end, casts, errors }));
await page.screenshot({ path: '/tmp/fishing-playtest.jpg', type: 'jpeg', quality: 85 });
await browser.close();
server.close();
if (errors.length || end.catches < 1) process.exit(1);
