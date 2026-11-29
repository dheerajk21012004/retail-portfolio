import '@fontsource-variable/inter/opsz.css';
import '@fontsource-variable/newsreader/opsz.css';
import './style.css';
import c from './case.json';
import looks from '../looks.json';
import photos from './photos.json';

const $ = (s) => document.querySelector(s);
const base = import.meta.env.BASE_URL;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!calm) document.documentElement.classList.add('motion');
const pct = (v, d = 0) => `${(v * 100).toFixed(d)}%`;
const num = (v) => Math.round(v).toLocaleString('en-GB');
const money = (v) => `£${Math.round(v).toLocaleString('en-GB')}`;
const k = (v) => (v >= 1e6 ? `£${(v / 1e6).toFixed(1)}m` : v >= 1000 ? `£${Math.round(v / 1000)}k` : money(v));
const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
const once = (el, fn, threshold = 0.3) => {
  const io = new IntersectionObserver((seen) => seen[0].isIntersecting && (io.disconnect(), fn()), { threshold });
  io.observe(el);
};

// Monday of an ISO week, as "8 Nov"
function weekStart(year, week, withYear = false) {
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const d = new Date(jan4 - ((jan4.getUTCDay() || 7) - 1) * 864e5 + (week - 1) * 7 * 864e5);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(withYear && { year: 'numeric' }), timeZone: 'UTC' });
}

/* ---------------- Hero: live month count, rolling figures, ticker ---------------- */
const now = new Date();
const floorMonths = (now.getFullYear() - 2024) * 12 + now.getMonth() - 3; // Primark since April 2024
$('#months').textContent = floorMonths;

// Odometer roll, adapted from taste-skill's counter-rolls moment (MIT, Leonxlnx): each digit strip starts
// and ends on its real digit, so the figure always reads correctly at rest.
function roll(el, delay) {
  const text = el.textContent.trim();
  el.setAttribute('aria-label', text);
  el.textContent = '';
  let col = 0;
  for (const ch of text) {
    const span = document.createElement('span');
    span.setAttribute('aria-hidden', 'true');
    if (!/\d/.test(ch)) {
      span.textContent = ch;
      el.append(span);
      continue;
    }
    const turns = Math.min(4, ++col);
    span.className = 'roll';
    const strip = document.createElement('span');
    strip.className = 'roll-strip';
    strip.textContent = Array.from({ length: turns * 10 + 1 }, (_, d) => (+ch + d) % 10).join('\n');
    span.append(strip);
    el.append(span);
    strip.animate([{ transform: 'translateY(0)' }, { transform: `translateY(-${turns * 10}em)` }], { duration: 1300 + col * 150, delay, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
}
if (!calm) document.querySelectorAll('[data-roll]').forEach((el, i) => roll(el, 350 + i * 90));

const tick = [
  ['Plan error', pct(c.wapePlan, 1), 'up'],
  ['Flat plan error', pct(c.wapeFlat, 1), 'down'],
  ['Peak week', `w/c ${weekStart(2010, c.peakWeek2010, true)}`, ''],
  ['Top fifth of the range', `${pct(c.topFifthShare)} of sales`, ''],
  ['Returns', pct(c.returnsRate, 1), 'down'],
  ['UK share', pct(c.ukShare), ''],
  ['Lines in range', num(c.skus2011), ''],
  ['Stores reported on', '4', 'up'],
  ['Months on the floor', String(floorMonths), 'up'],
];
const tickHtml = tick.map(([l, v, d]) => `<span class="tk"><b>${l}</b> <em class="${d}">${v}</em></span>`).join('');
$('#ticker').innerHTML = tickHtml + tickHtml;

/* ---------------- Timeline: a Gantt chart of the career ---------------- */
const nowKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
const roles = [
  { id: 'family', label: 'Supervisor', org: 'Family textile and furnishings store', from: null, to: null, figs: [['▲', 'Sales after my display change'], ['1', 'Store run day to day']] },
  { id: 'degree', label: 'BSc Artificial Intelligence', org: 'Anglia Ruskin University, Cambridge', from: '2023-09', to: '2026-06', figs: [['1st', 'First Class Honours'], ['AI', 'Statistics, ML and forecasting']] },
  { id: 'tc', label: 'Team lead', org: 'Together Culture, Cambridge charity', from: '2024-01', to: '2024-12', loose: true, figs: [['1', 'Fragile Excel system replaced'], ['1', 'Database delivered to a real client']] },
  { id: 'primark', label: 'Customer Adviser', org: 'Primark, Cambridge', from: '2024-04', to: nowKey, figs: [[String(floorMonths), 'Months on the shop floor'], ['2+', 'Colleague of the Quarter'], ['1', 'Section I run myself']] },
  { id: 'noc', label: 'AI and Data Analyst', org: 'National Oriental Co. LLC, remote', from: '2026-02', to: '2026-06', figs: [['4', 'Stores reported on'], ['▲', 'Sales improved in all four'], ['1', 'Source of truth, built from nothing']] },
];
const m = (key) => {
  const [y, mo] = key.split('-').map(Number);
  return (y - 2023) * 12 + mo - 9; // months since Sep 2023
};
const span = m(nowKey) + 1;
const gantt = $('#gantt');
gantt.style.setProperty('--months', span);
gantt.innerHTML =
  `<div class="g-axis" aria-hidden="true"><span class="g-before">Before</span>${[2024, 2025, 2026].map((y) => `<span style="--at:${m(`${y}-01`)}">${y}</span>`).join('')}<span class="g-now" style="--at:${span - 1}">Now</span></div>` +
  roles
    .map((r) => {
      const at = r.from ? m(r.from) : -1;
      const len = r.from ? m(r.to) - m(r.from) + 1 : 1;
      return `<button class="g-row" type="button" data-id="${r.id}" aria-pressed="false"><span class="g-label"><b>${r.label}</b><small>${r.org}</small></span><span class="g-track"><span class="g-bar${r.from ? '' : ' g-early'}${r.loose ? ' g-loose' : ''}" style="--at:${at};--len:${len}"></span></span></button>`;
    })
    .join('');
function showRole(id) {
  const r = roles.find((x) => x.id === id);
  gantt.querySelectorAll('.g-row').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === id));
  const mon = (key) => new Date(`${key}-01T00:00`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  const when = r.from ? `${mon(r.from)} to ${r.to === nowKey ? 'now' : mon(r.to)}` : 'Before Cambridge';
  $('#detail').innerHTML = `<p class="d-when">${r.loose ? 'During 2024' : when}</p><h3>${r.label}</h3><p class="d-org">${r.org}</p><dl>${r.figs.map(([v, l]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
}
gantt.addEventListener('click', (e) => e.target.closest('.g-row') && showRole(e.target.closest('.g-row').dataset.id));
showRole('primark');
if (calm) gantt.classList.add('grown');
else once(gantt, () => gantt.classList.add('grown'));

/* ---------------- Sales driver tree ---------------- */
const levers = [
  { id: 'traffic', name: 'Traffic', base: 5000, fmt: num, unit: 'visitors', mine: 'Display change at the family store: sales up' },
  { id: 'conv', name: 'Conversion', base: 0.2, fmt: (v) => pct(v, 1), unit: 'buy something', mine: 'Colleague of the Quarter, 2+ times' },
  { id: 'upt', name: 'UPT', base: 1.8, fmt: (v) => v.toFixed(2), unit: 'units a sale', mine: 'I sell outfits, not items', href: '#looks' },
  { id: 'aur', name: 'AUR', base: 85, fmt: (v) => `£${v.toFixed(2)}`, unit: 'a unit', mine: 'Full price beats markdown: buy it right', href: '#buy' },
];
const lift = Object.fromEntries(levers.map((l) => [l.id, 0]));
const tree = $('#tree');
tree.innerHTML = `
  <div class="node node-top" id="n-sales"><span class="n-name">Sales</span><strong></strong><em></em><small>Reported weekly across 4 stores</small></div>
  <div class="tree-mid">
    <div class="node" id="n-trans"><span class="n-name">Transactions</span><strong></strong><em></em></div>
    <div class="node" id="n-atv"><span class="n-name">ATV</span><strong></strong><em></em></div>
  </div>
  <div class="tree-leaves">${levers
    .map(
      (l) => `<div class="node leaf" id="n-${l.id}">
      <span class="n-name">${l.name}</span><strong></strong><em></em><small>${l.unit}</small>
      <input type="range" min="-40" max="40" step="5" value="0" aria-label="${l.name} change" data-lever="${l.id}">
      ${l.href ? `<a class="mine" href="${l.href}">${l.mine}</a>` : `<span class="mine">${l.mine}</span>`}
    </div>`,
    )
    .join('')}</div>`;
const val = (id) => levers.find((l) => l.id === id).base * (1 + lift[id] / 100);
const setNode = (id, v, b, fmt) => {
  const n = $(`#n-${id}`);
  const d = v / b - 1;
  n.querySelector('strong').textContent = fmt(v);
  const em = n.querySelector('em');
  const flat = Math.abs(d) < 0.0005;
  em.textContent = flat ? 'base' : `${d > 0 ? '▲' : '▼'} ${pct(Math.abs(d), 1)}`;
  em.className = flat ? '' : d > 0 ? 'pos' : 'neg';
};
function drive() {
  levers.forEach((l) => setNode(l.id, val(l.id), l.base, l.fmt));
  const b = Object.fromEntries(levers.map((l) => [l.id, l.base]));
  setNode('trans', val('traffic') * val('conv'), b.traffic * b.conv, num);
  setNode('atv', val('upt') * val('aur'), b.upt * b.aur, money);
  setNode('sales', val('traffic') * val('conv') * val('upt') * val('aur'), b.traffic * b.conv * b.upt * b.aur, money);
}
tree.addEventListener('input', (e) => {
  if (!e.target.dataset.lever) return;
  lift[e.target.dataset.lever] = +e.target.value;
  drive();
});
drive();

/* ---------------- Forecast game: draw your own Christmas ---------------- */
const known = c.history2011.slice(0, c.cut);
const target = c.weeks.length; // week 36 to the end of the data
const guess = Array(target).fill(null);
const draw = $('#draw');
let revealed = false;
let hint = false;
let lastSet = null;
const wape = (f) => c.actual.reduce((s, a, i) => s + Math.abs(a - f[i]), 0) / c.actual.reduce((s, a) => s + a, 0);

function drawGame() {
  const W = draw.clientWidth;
  const H = Math.max(260, Math.min(420, W * 0.45));
  const pad = { l: 48, r: 10, t: 14, b: 26 };
  const n = c.cut + target;
  const max = 500000;
  const from = W < 560 ? 18 : 0; // phones start in May, so the drawing zone is wide enough for a thumb
  const x = (i) => pad.l + ((i - from) / (n - 1 - from)) * (W - pad.l - pad.r);
  const y = (v) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const path = (vals, off) => vals.map((v, i) => (v == null ? '' : `${i === 0 || vals[i - 1] == null ? 'M' : 'L'}${x(i + off).toFixed(1)},${y(v).toFixed(1)}`)).join('');
  const months = [[1, 'Jan'], [9, 'Mar'], [18, 'May'], [27, 'Jul'], [36, 'Sep'], [44, 'Nov']];
  draw.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="Weekly sales for 2011. January to August shown, September to December left for you to draw.">
    <rect class="zone" x="${x(c.cut - 0.5)}" y="${pad.t}" width="${W - pad.r - x(c.cut - 0.5)}" height="${H - pad.t - pad.b}" rx="8"/>
    ${[0, 1e5, 2e5, 3e5, 4e5, 5e5].map((t) => `<g class="tick"><line x1="${pad.l}" x2="${W - pad.r}" y1="${y(t)}" y2="${y(t)}"/><text x="${pad.l - 8}" y="${y(t) + 4}" text-anchor="end">${k(t)}</text></g>`).join('')}
    ${months.filter(([wk]) => wk - 1 >= from).map(([wk, l]) => `<text class="xl" x="${x(wk - 1)}" y="${H - 6}">${l}</text>`).join('')}
    ${hint ? `<path class="line ly" d="${path(c.history2010.slice(from, n), from)}"/>` : ''}
    <path class="line known" d="${path(known.slice(from), from)}"/>
    ${revealed ? `<path class="line plan" d="${path([known.at(-1), ...c.plan], c.cut - 1)}"/><path class="line actual reveal" d="${path([known.at(-1), ...c.actual], c.cut - 1)}" pathLength="1"/>` : ''}
    <path class="line guess" d="${path([known.at(-1), ...guess], c.cut - 1)}"/>
    ${guess.every((g) => g == null) && !revealed ? `<text class="draw-here" x="${(x(c.cut) + x(n - 1)) / 2}" y="${y(250000)}" text-anchor="middle">${W < 560 ? 'Draw' : 'Draw here'}</text>` : ''}
  </svg>`;
  const svg = draw.querySelector('svg');
  const setAt = (e) => {
    const r = svg.getBoundingClientRect();
    const i = Math.round(((e.clientX - r.left - pad.l) / (W - pad.l - pad.r)) * (n - 1 - from)) + from - c.cut;
    if (i < 0 || i >= target) return;
    const v = Math.max(0, Math.min(max, (1 - (e.clientY - r.top - pad.t) / (H - pad.t - pad.b)) * max));
    // fill any weeks a fast swipe skipped, so the line stays unbroken
    if (lastSet && Math.abs(i - lastSet.i) > 1) {
      const dir = Math.sign(i - lastSet.i);
      for (let j = lastSet.i + dir; j !== i; j += dir) guess[j] = lastSet.v + ((v - lastSet.v) * (j - lastSet.i)) / (i - lastSet.i);
    }
    guess[i] = v;
    lastSet = { i, v };
    drawGame();
  };
  if (!revealed) {
    svg.addEventListener('pointerdown', (e) => {
      draw.dataset.drawing = e.pointerId;
      lastSet = null;
      setAt(e);
    });
  }
  draw.setAt = revealed ? null : setAt;
  $('#reveal').disabled = revealed || guess.some((g) => g == null);
  $('#game-tip').textContent = revealed ? 'Navy is what really sold. Amber was my plan.' : guess.some((g) => g == null) ? 'Drag across the shaded weeks to draw your forecast.' : 'Happy with it? Reveal what really sold.';
}
// the svg is redrawn while you drag, so the drag is followed on the box that holds it
draw.addEventListener('pointermove', (e) => draw.dataset.drawing && draw.setAt?.(e));
addEventListener('pointerup', () => delete draw.dataset.drawing);
$('#hint').onclick = (e) => {
  hint = !hint;
  e.currentTarget.setAttribute('aria-pressed', hint);
  drawGame();
};
$('#reset').onclick = () => {
  guess.fill(null);
  revealed = false;
  $('#scores').hidden = true;
  drawGame();
};
$('#reveal').onclick = () => {
  revealed = true;
  drawGame();
  const you = wape(guess);
  $('#score-you').textContent = pct(you);
  $('#score-me').textContent = pct(c.wapePlan);
  $('#score-flat').textContent = pct(c.wapeFlat);
  $('#score-you').className = you <= c.wapePlan ? 'pos' : you <= c.wapeFlat ? '' : 'neg';
  $('#score-line').textContent = you <= c.wapePlan ? "You beat me. I'd love to hear how." : `I came in at ${pct(c.wapePlan)} by reading last year's shape. Let's compare notes.`;
  $('#scores').hidden = false;
};
drawGame();
new ResizeObserver(() => drawGame()).observe(draw);

/* ---------------- Trading calendar heatmap ---------------- */
const rows = c.weekTable.map(([yr, wk, sales, orders, units]) => ({ yr, wk, sales, orders, units }));
$('#week-count').textContent = rows.length;
const lo = Math.min(...rows.map((r) => r.sales));
const hi = Math.max(...rows.map((r) => r.sales));
const cal = $('#cal');
const monthStarts = [[1, 'Jan'], [9, 'Mar'], [18, 'May'], [27, 'Jul'], [36, 'Sep'], [44, 'Nov']];
cal.innerHTML =
  [2010, 2011]
    .map(
      (yr) => `<div class="cal-year"><span class="cal-label">${yr}</span><div class="cal-months" aria-hidden="true">${monthStarts.map(([w, l]) => `<span style="--w:${w}">${l}</span>`).join('')}</div>
    <div class="cal-grid" role="group" aria-label="${yr}">${Array.from({ length: 52 }, (_, i) => {
      const r = rows.find((x) => x.yr === yr && x.wk === i + 1);
      if (!r) return `<span class="cell empty" aria-hidden="true"></span>`;
      const t = (r.sales - lo) / (hi - lo);
      return `<button class="cell" type="button" tabindex="-1" style="--t:${t.toFixed(3)}" data-yr="${yr}" data-wk="${i + 1}" aria-label="Week of ${weekStart(yr, i + 1, true)}, ${k(r.sales)}"></button>`;
    }).join('')}</div></div>`,
    )
    .join('') + `<div class="cal-key" aria-hidden="true"><span>${k(lo)}</span><i></i><span>${k(hi)}</span></div>`;
const cells = [...cal.querySelectorAll('button.cell')];
function pickWeek(btn, focus = false) {
  cells.forEach((b) => {
    b.tabIndex = -1;
    b.classList.remove('on');
  });
  btn.tabIndex = 0;
  btn.classList.add('on');
  if (focus) btn.focus();
  const r = rows.find((x) => x.yr === +btn.dataset.yr && x.wk === +btn.dataset.wk);
  const ly = rows.find((x) => x.yr === r.yr - 1 && x.wk === r.wk);
  const vs = ly ? r.sales / ly.sales - 1 : null;
  $('#week-card').innerHTML = `<p class="d-when">Week ${r.wk} · w/c ${weekStart(r.yr, r.wk, true)}</p>
    <p class="wk-sales">${money(r.sales)}</p>${vs == null ? '<p class="wk-vs">First year of data</p>' : `<p class="wk-vs ${vs >= 0 ? 'pos' : 'neg'}">${vs >= 0 ? '▲' : '▼'} ${pct(Math.abs(vs))} vs last year</p>`}
    <dl><div><dt>Orders</dt><dd>${num(r.orders)}</dd></div><div><dt>Average order</dt><dd>${money(r.sales / r.orders)}</dd></div>
    <div><dt>Units per order</dt><dd>${Math.round(r.units / r.orders)}</dd></div><div><dt>Average unit price</dt><dd>£${(r.sales / r.units).toFixed(2)}</dd></div></dl>
    <p class="wk-note">Wholesale orders, so units per order run high. Same maths as UPT and AUR in a store.</p>`;
}
cal.addEventListener('click', (e) => e.target.closest('button.cell') && pickWeek(e.target.closest('button.cell')));
cal.addEventListener('pointerover', (e) => e.pointerType === 'mouse' && e.target.closest('button.cell') && pickWeek(e.target.closest('button.cell')));
cal.addEventListener('keydown', (e) => {
  const i = cells.indexOf(document.activeElement);
  const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (i < 0 || !d) return;
  e.preventDefault();
  pickWeek(cells[Math.max(0, Math.min(cells.length - 1, i + d))], true);
});
pickWeek(cells.find((b) => b.dataset.yr === '2010' && +b.dataset.wk === c.peakWeek2010));

/* ---------------- Buying simulator ---------------- */
function chart(el, { labels, lines = [], bars = [], fmt, label }) {
  const paint = () => {
    const W = el.clientWidth;
    const H = 240;
    const pad = { l: 52, r: 10, t: 12, b: 26 };
    const raw = Math.max(...lines.flatMap((s) => s.values), ...bars.flatMap((s) => s.values)) / 4;
    const mag = 10 ** Math.floor(Math.log10(raw || 1));
    const step = [1, 2, 2.5, 5, 10].map((t) => t * mag).find((t) => t >= raw);
    const x = (i) => pad.l + (i + 0.5) * ((W - pad.l - pad.r) / labels.length);
    const y = (v) => pad.t + (1 - v / (step * 4)) * (H - pad.t - pad.b);
    const bw = ((W - pad.l - pad.r) / labels.length) * 0.56;
    const every = Math.ceil(labels.length / Math.max(2, Math.floor(W / 70)));
    el.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${label}">
      ${[0, 1, 2, 3, 4].map((t) => `<g class="tick"><line x1="${pad.l}" x2="${W - pad.r}" y1="${y(t * step)}" y2="${y(t * step)}"/><text x="${pad.l - 8}" y="${y(t * step) + 4}" text-anchor="end">${fmt(t * step)}</text></g>`).join('')}
      ${labels.map((l, i) => (i % every ? '' : `<text class="xl" x="${x(i)}" y="${H - 6}" text-anchor="middle">${l}</text>`)).join('')}
      ${bars.map((s) => s.values.map((v, i) => `<rect class="${s.cls}" x="${x(i) - bw / 2}" y="${y(v)}" width="${bw}" height="${Math.max(0, y(0) - y(v))}" rx="3"/>`).join('')).join('')}
      ${lines.map((s) => `<path class="line ${s.cls}" d="${s.values.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join('')}"/>`).join('')}
    </svg>`;
  };
  paint();
  if (!el.paint) new ResizeObserver(() => el.paint()).observe(el);
  el.paint = paint;
}
const h = c.hero;
const hLabels = h.weeks.map((w) => weekStart(2011, w));
const totalDemand = h.forecast.reduce((a, b) => a + b, 0);
const inUnits = $('#in-units');
const inPromo = $('#in-promo');
inUnits.max = Math.ceil((totalDemand * 1.6) / 100) * 100;
inUnits.value = Math.round((totalDemand * 0.7) / 100) * 100;
$('#sim-item').innerHTML = `<b>${esc(h.name)}</b><span>£${h.price.toFixed(2)} · most ordered line that autumn · forecast <b>${num(totalDemand)}</b> units</span>`;
function simulate() {
  const units = +inUnits.value;
  const demand = h.forecast.map((d) => d * (1 + inPromo.value / 100));
  const want = demand.reduce((a, b) => a + b, 0);
  let stock = units;
  let sold = 0;
  let outAt = -1;
  const left = demand.map((d, i) => {
    const s = Math.min(stock, d);
    stock -= s;
    sold += s;
    if (stock <= 0 && outAt < 0 && i < demand.length - 1) outAt = i;
    return stock;
  });
  $('#out-units').textContent = num(units);
  $('#out-promo').textContent = `+${inPromo.value}%`;
  $('#k-cover').textContent = (units / (want / demand.length)).toFixed(1);
  $('#k-sell').textContent = units ? pct(sold / units) : '0%';
  $('#k-out').textContent = outAt < 0 ? 'Never' : `w/c ${hLabels[outAt]}`;
  $('#k-lost').textContent = money((want - sold) * h.price);
  $('#k-left').textContent = money(stock * h.price);
  $('#k-lost').className = want - sold > 1 ? 'neg' : '';
  $('#k-left').className = stock > units * 0.15 ? 'warn' : '';
  chart($('#sim-chart'), { labels: hLabels, fmt: num, label: `Weekly demand and stock left for ${h.name}`, bars: [{ cls: 'demand', values: demand }], lines: [{ cls: 'stock', values: left }] });
}
inUnits.addEventListener('input', simulate);
inPromo.addEventListener('input', simulate);
simulate();

/* ---------------- Looks: pieces per outfit is my own UPT ---------------- */
const pieces = (l) => l.pieces.split(/,\s*|\s+and\s+/).map((p) => p.replace(/^(a|an|the) /i, '').trim()).filter(Boolean);
const allUpt = looks.map((l) => pieces(l).length);
$('#avg-upt').textContent = (allUpt.reduce((a, b) => a + b, 0) / allUpt.length).toFixed(1);
$('#looks-grid').innerHTML = ['suit.jpg', 'cliff-walk.jpg', 'crochet-shirt.jpg', 'patchwork.jpg', 'green-cardigan.jpg', 'summer-knit.jpg']
  .map((f) => [looks.find((l) => l.photo === f), photos[f]])
  .filter(([l, p]) => l && p)
  .map(
    ([l, p]) => `<button class="look" type="button" aria-expanded="false">
      <img src="${base}looks/${p.id}.jpg" width="${p.w}" height="${p.h}" alt="${esc(l.alt || `Dheeraj wearing ${l.pieces.charAt(0).toLowerCase()}${l.pieces.slice(1)}`)}" loading="lazy" decoding="async" style="background:${p.color}">
      <span class="upt"><b>${pieces(l).length}</b> pieces</span>
      <span class="look-list"><b>${esc(l.name)}</b>${pieces(l).map((x) => `<span>${esc(x)}</span>`).join('')}</span>
    </button>`,
  )
  .join('');
$('#looks-grid').addEventListener('click', (e) => {
  const b = e.target.closest('.look');
  if (b) b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true');
});

