import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';

const CHROME = process.env.CHROME_PATH || process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-linux64/chrome-headless-shell';
const rootDir = path.resolve(import.meta.dirname, '..');
const outPath = path.join(rootDir, 'assets/images/social-card.png');

const cardHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  @font-face {
    font-family: Geist;
    src: url("/assets/fonts/geist-variable.woff2") format("woff2");
    font-weight: 100 900;
    font-style: normal;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1200px;
    height: 630px;
    overflow: hidden;
    background: #f7f7f5;
    color: #1d1d1b;
    font-family: Geist, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  .card {
    width: 1200px;
    height: 630px;
    display: grid;
    grid-template-columns: 560px 640px;
    background: #f7f7f5;
  }
  .left {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 56px 40px 56px 64px;
  }
  .brand {
    display: inline-flex;
    align-items: center;
    gap: 16px;
  }
  .brand img {
    width: 44px;
    height: 44px;
    filter: invert(.11);
  }
  .brand span {
    font-size: 32px;
    font-weight: 660;
    letter-spacing: -.035em;
    color: #1d1d1b;
  }
  h1 {
    font-size: 62px;
    font-weight: 680;
    letter-spacing: -.048em;
    line-height: 1.05;
    color: #1d1d1b;
    max-width: 11ch;
  }
  .meta {
    display: flex;
    align-items: center;
    gap: 14px;
    font-size: 22px;
    font-weight: 540;
    color: #595954;
  }
  .meta strong {
    color: #1b5eb0;
    font-weight: 600;
  }
  .right {
    position: relative;
    padding: 44px 0 0 12px;
    overflow: hidden;
  }
  .frame {
    width: 720px;
    height: 586px;
    border: 1px solid #d4d4ce;
    border-right: 0;
    border-bottom: 0;
    border-radius: 16px 0 0 0;
    overflow: hidden;
    background: #ffffff;
    box-shadow: -14px 20px 54px -24px rgba(29, 29, 27, 0.28);
  }
  .frame img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: left top;
  }
</style>
</head>
<body>
  <div class="card">
    <div class="left">
      <div class="brand">
        <img src="/assets/mark.svg" alt="">
        <span>Carmine Potirniche</span>
      </div>
      <h1>I design and build software end to end.</h1>
      <div class="meta"><strong>carminepotirniche.com</strong><span>·</span><span>Umbratic · Relua</span></div>
    </div>
    <div class="right">
      <div class="frame">
        <img src="/assets/images/umbratic-demo-light.webp" alt="">
      </div>
    </div>
  </div>
</body>
</html>`;

const MIME = { '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png' };
const server = http.createServer(async (req, res) => {
  if (req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(cardHtml);
    return;
  }
  try {
    const full = path.resolve(rootDir, '.' + decodeURIComponent(req.url.split('?')[0]));
    const data = await fs.readFile(full);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
});
await new Promise(res => server.listen(0, '127.0.0.1', res));
const port = server.address().port;

const proc = spawn(CHROME, [
  '--remote-debugging-port=0', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--hide-scrollbars', 'about:blank',
], { stdio: ['ignore', 'pipe', 'pipe'] });

const wsUrl = await new Promise((resolve, reject) => {
  let err = '';
  const onData = c => { err += c.toString(); const m = err.match(/DevTools listening on (ws:\/\/[^\s]+)/); if (m) resolve(m[1]); };
  proc.stderr.on('data', onData); proc.stdout.on('data', onData);
  proc.on('exit', code => reject(new Error(`Chrome exited ${code}: ${err}`)));
});

const ws = new WebSocket(wsUrl);
await new Promise((res, rej) => { ws.addEventListener('open', res, { once: true }); ws.addEventListener('error', rej, { once: true }); });
let cid = 0;
const pending = new Map();
const listeners = new Map();
ws.addEventListener('message', ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
  else if (m.method && listeners.has(m.method)) for (const fn of listeners.get(m.method)) fn(m.params);
});
const send = (method, params = {}, sessionId) => {
  const id = ++cid;
  ws.send(JSON.stringify(sessionId ? { id, method, params, sessionId } : { id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
};
const on = (method, fn) => { if (!listeners.has(method)) listeners.set(method, []); listeners.get(method).push(fn); };

try {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride', { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false }, sessionId);
  const loaded = new Promise(res => on('Page.loadEventFired', res));
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/` }, sessionId);
  await loaded;
  await send('Runtime.evaluate', { expression: 'document.fonts && document.fonts.ready', awaitPromise: true }, sessionId);
  await new Promise(r => setTimeout(r, 200));
  const { data } = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1200, height: 630, scale: 1 } }, sessionId);
  await fs.writeFile(outPath, Buffer.from(data, 'base64'));
  console.log(`Rendered ${outPath} (1200x630)`);
} finally {
  ws.close();
  proc.kill('SIGTERM');
  server.close();
}
