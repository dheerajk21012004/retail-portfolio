// Renders the link preview card (public/og.jpg, 1200x630) with headless Chrome or Edge,
// using the case study numbers. Run after scripts/case.py: npm run og
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';

const browser = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find((p) => p && fs.existsSync(p));
if (!browser) throw new Error('No Chrome or Edge found, set CHROME=/path/to/chrome');

const font = (pkg, file) => fs.readFileSync(`node_modules/@fontsource-variable/${pkg}/files/${file}`).toString('base64');
const c = JSON.parse(fs.readFileSync('src/case.json', 'utf8'));

// plan and actual as two lines in a 470x250 box
const W = 470;
const H = 220;
const max = Math.max(...c.plan, ...c.actual) * 1.1;
const line = (v) => v.map((y, i) => `${i ? 'L' : 'M'}${((i / (v.length - 1)) * W).toFixed(1)},${(H - (y / max) * H).toFixed(1)}`).join('');

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: N; src: url(data:font/woff2;base64,${font('newsreader', 'newsreader-latin-opsz-normal.woff2')}) format('woff2'); font-weight: 200 800; }
@font-face { font-family: I; src: url(data:font/woff2;base64,${font('inter', 'inter-latin-opsz-normal.woff2')}) format('woff2'); font-weight: 100 900; }
html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; background: radial-gradient(50% 70% at 85% 15%, rgb(217 178 95 / .25), transparent 70%), #0a1328; color: #f2ead8; font-family: I, sans-serif; }
.page { position: absolute; inset: 56px 64px; border-top: 3px solid #d9b25f; }
.kicker { margin-top: 26px; color: #d9b25f; font-size: 17px; font-weight: 650; letter-spacing: .12em; text-transform: uppercase; }
h1 { margin: 16px 0 0; width: 560px; font: 500 64px/1.02 N, serif; letter-spacing: -.01em; }
.name { margin-top: 26px; font-size: 22px; font-weight: 600; }
.name span { color: #9aa6c4; font-weight: 400; }
.chart { position: absolute; right: 0; top: 40px; width: ${W}px; padding: 22px 24px; background: #12203f; border: 1px solid #233561; border-radius: 16px; }
.chart b { display: block; margin-bottom: 14px; font: 500 22px N, serif; }
.keys { display: flex; align-items: center; gap: 10px; margin-top: 8px; color: #9aa6c4; font-size: 16px; }
.keys i { width: 22px; height: 4px; border-radius: 2px; margin-left: 8px; }
.big { position: absolute; left: 0; bottom: 0; display: flex; gap: 48px; }
.big div { font-size: 16px; color: #9aa6c4; }
.big strong { display: block; font: 500 46px N, serif; color: #f2ead8; }
.big .up { color: #4ad59a; }
</style>
<div class="page">
  <div class="kicker">Trading dashboard · Business Planner Associate</div>
  <h1>Can you forecast Christmas better than me?</h1>
  <div class="name">Dheeraj Kodwani <span>· First Class BSc AI</span></div>
  <div class="chart"><b>My Christmas plan against what sold</b>
    <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" overflow="visible">
      <path d="${line(c.plan)}" fill="none" stroke="#f0cd83" stroke-width="4" stroke-linejoin="round"/>
      <path d="${line(c.actual)}" fill="none" stroke="#86a9ff" stroke-width="5" stroke-linejoin="round"/>
    </svg><div class="keys"><i style="background:#f0cd83"></i>My plan<i style="background:#86a9ff"></i>What sold</div></div>
  <div class="big">
    <div><strong class="up">${Math.round(c.wapePlan * 100)}%</strong>forecast error</div>
    <div><strong>4 stores</strong>reporting built</div>
    <div><strong>2+ years</strong>on the shop floor</div>
  </div>
</div>`;

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'og-'));
const page = path.join(dir, 'og.html');
const png = path.join(dir, 'og.png');
fs.writeFileSync(page, html);
execFileSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1200,630', '--virtual-time-budget=3000', `--screenshot=${png}`, pathToFileURL(page).href], { stdio: 'ignore' });
await sharp(png).resize(1200, 630).jpeg({ quality: 86, mozjpeg: true }).toFile('public/og.jpg');
fs.rmSync(dir, { recursive: true, force: true });
console.log('public/og.jpg written');
