#!/usr/bin/env node
// Flicker and flash check for the film mode.
//
// Steps through every shot frame by frame in a headless browser and reports, per shot:
//   outliers  frames whose mean brightness differs from both neighbours (a single-frame jump)
//   unrest    mean frame-to-frame change of brightness in percent
//   flashes   pixels that are bright in one frame only (darker by --delta in the frame before
//             and after): mean, 95th percentile and maximum per frame
// With --map <dir> it also writes one PNG per listed shot with the flashing pixels in red, so you
// can see where they sit (water, one model, particles, moving thin lines).
//
// The app must offer the test hooks from references/architecture.md:
//   window.ready, app.manual, app.step(dt), app.film.list[i] = { id, dur }, app.film.go(i),
//   app.film.i, app.film.tau
//
// Usage:
//   node flicker-check.mjs --url http://localhost:5173/?fix [--shots 13,18] [--map out/]
//        [--start "app.ui.begin('film')"] [--canvas canvas] [--fps 30] [--size 1280x720]
//        [--bright 150] [--delta 70] [--crop 0.14]
//
// Needs playwright-core and a local Chrome (uses the real GPU; software rendering hides nothing
// but is slow). Read the numbers as leads, then look at the map: thin bright lines that move
// with the camera and drifting particles also count as flashes and are harmless.
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const url = arg('url'); if (!url) { console.error('--url is required'); process.exit(2); }
const only = (arg('shots', '') || '').split(',').filter(Boolean), mapDir = arg('map', '');
const [W, H] = arg('size', '1280x720').split('x').map(Number), fps = +arg('fps', 30);
const o = { canvas: arg('canvas', 'canvas'), bright: +arg('bright', 150), delta: +arg('delta', 70), crop: +arg('crop', 0.14), dt: 1 / fps, W, H };
const start = arg('start', '');

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', e => console.log('PAGE ERROR', String(e.stack || e).slice(0, 300)));
await page.goto(url);
await page.waitForFunction('window.ready', null, { timeout: 120000 });
await page.evaluate(`app.manual = true; ${start}`);
await page.waitForTimeout(1500);
const ids = await page.evaluate('app.film.list.map(s => String(s.id))');
if (mapDir) fs.mkdirSync(mapDir, { recursive: true });
let bad = 0;

for (let i = 0; i < ids.length; i++) {
  if (only.length && !only.includes(ids[i])) continue;
  const r = await page.evaluate(async ([i, o, wantMap]) => {
    const F = app.film, el = document.querySelector(o.canvas), c = document.createElement('canvas'); c.width = o.W; c.height = o.H;
    const x = c.getContext('2d', { willReadFrequently: true }), y0 = Math.round(o.H * o.crop), h = o.H - 2 * y0, n = o.W * h;
    const acc = wantMap ? new Uint16Array(n) : null, L = [], fl = [], fr = [];
    F.go(i); if (F.audio) F.audio.muted = true; const dur = F.list[i].dur; let k = 0;
    while (F.i === i && F.tau < dur - .2 && k < 3600) {
      app.step(o.dt); k++;
      x.drawImage(el, 0, 0, o.W, o.H); const px = x.getImageData(0, y0, o.W, h).data, l = new Uint8Array(n); let s = 0;
      for (let q = 0; q < n; q++) { const v = (px[q * 4] * 3 + px[q * 4 + 1] * 6 + px[q * 4 + 2]) / 10; l[q] = v; s += v; }
      L.push(s / n); fr.push(l); if (fr.length > 3) fr.shift();
      if (fr.length === 3) { const [a, m, z] = fr; let c2 = 0; for (let q = 0; q < n; q++) if (m[q] > o.bright && a[q] < m[q] - o.delta && z[q] < m[q] - o.delta) { c2++; if (acc) acc[q]++; } fl.push(c2); }
      if (k % 60 === 0) await new Promise(r => setTimeout(r, 0));
    }
    let out = 0, worst = 0, at = 0, hf = 0;
    for (let q = 1; q < L.length - 1; q++) { const e = Math.abs(L[q] - (L[q - 1] + L[q + 1]) / 2) / Math.max(8, L[q]); if (e > .05) out++; if (e > worst) { worst = e; at = q; } }
    for (let q = 1; q < L.length; q++) hf += Math.abs(L[q] - L[q - 1]) / Math.max(8, L[q]);
    const srt = [...fl].sort((a, b) => a - b); let png = null;
    if (acc) { const im = x.getImageData(0, y0, o.W, h), d = im.data; for (let q = 0; q < n; q++) { d[q * 4] *= .45; d[q * 4 + 1] *= .45; d[q * 4 + 2] *= .45; if (acc[q]) { d[q * 4] = 255; d[q * 4 + 1] = Math.min(255, 60 * acc[q]); d[q * 4 + 2] = 0; } } c.height = h; x.putImageData(im, 0, 0); png = c.toDataURL('image/png'); }
    return { frames: k, out, worst, at: at * o.dt, unrest: 100 * hf / Math.max(1, L.length), mean: fl.reduce((a, b) => a + b, 0) / Math.max(1, fl.length), p95: srt[Math.floor(srt.length * .95)] || 0, max: srt.at(-1) || 0, png };
  }, [i, o, !!mapDir]);
  if (r.png) fs.writeFileSync(`${mapDir}/flash-${ids[i]}.png`, Buffer.from(r.png.split(',')[1], 'base64'));
  const flag = r.out > 10 || r.unrest > 3 ? '  <-- flicker?' : r.p95 > 0.0008 * W * H ? '  <-- flashes? look at the map' : ''; if (flag) bad++;
  console.log(`${ids[i].padEnd(4)} frames ${String(r.frames).padStart(4)}  outliers ${String(r.out).padStart(3)} (worst ${(r.worst * 100).toFixed(0)} % at ${r.at.toFixed(1)} s)  unrest ${r.unrest.toFixed(2)} %  flashes mean ${r.mean.toFixed(0)} p95 ${r.p95} max ${r.max}${flag}`);
}
await browser.close();
console.log(bad ? `${bad} shot(s) flagged. A flag is a lead, not a verdict: cuts, muzzle flashes and explosions are real single-frame events.` : 'No shot flagged.');
