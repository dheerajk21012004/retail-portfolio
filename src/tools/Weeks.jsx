import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import c from '../case.json';
import { weekStart } from '../lib/plan';
import { still } from '../lib/data';
import { gbp, num } from '../ui';

const ROWS = c.weekTable.map(([yr, wk, sales, orders, units]) => ({ yr, wk, sales, orders, units }));
const LO = Math.min(...ROWS.map((r) => r.sales)), HI = Math.max(...ROWS.map((r) => r.sales));
const best = ROWS.findIndex((r) => r.sales === HI), worst = ROWS.findIndex((r) => r.sales === LO);
const YEARS = [2010, 2011];
const STOPS = [[240, 229, 207], [214, 160, 128], [180, 87, 58], [116, 42, 60]]; // cream, blush, rust, burgundy: the more sold, the deeper
const dye = (t, k = 1) => {
  const p = Math.min(2.999, t * 3), i = Math.floor(p);
  return `rgb(${STOPS[i].map((v, n) => Math.round((v + (STOPS[i + 1][n] - v) * (p - i)) * k)).join(' ')})`;
};

// 99 warp threads, one a week, with a cream weft going over and under them.
export default function Weeks() {
  const box = useRef(null);
  const canvas = useRef(null);
  const lift = useRef(ROWS.map(() => 0));
  const raf = useRef(0);
  const [W, setW] = useState(0);
  const [at, setAt] = useState(best);
  const bandH = W < 560 ? 88 : 112, gap = 30;
  const H = 2 * bandH + 2 * gap;
  const left = 4, step = (W - left * 2) / 52;
  const spot = (r) => [left + (r.wk - 1) * step, YEARS.indexOf(r.yr) * (bandH + gap) + gap];

  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    if (!W) return;
    const dpr = Math.min(devicePixelRatio || 1, 2), cv = canvas.current;
    cv.width = W * dpr; cv.height = H * dpr;
    const g = cv.getContext('2d');
    const thread = (r, i) => {
      const [x, y] = spot(r), up = lift.current[i], t = (r.sales - LO) / (HI - LO);
      const w = step * (0.9 + up * 0.9), x0 = x + step / 2 - w / 2, y0 = y - up * 10, h = bandH + up * 20;
      if (up > 0.02) { g.fillStyle = `rgb(50 20 25 / ${0.3 * up})`; g.fillRect(x0 + 3 * up, y0 + 5 * up, w, h); }
      const s = g.createLinearGradient(x0, 0, x0 + w, 0);
      s.addColorStop(0, dye(t, 0.74)); s.addColorStop(0.4, dye(t, 1.06)); s.addColorStop(1, dye(t, 0.78));
      g.fillStyle = s;
      g.fillRect(x0, y0, w, h);
      g.fillStyle = 'rgb(255 255 255 / .16)';
      for (let q = y0 + 2; q < y0 + h; q += 5) g.fillRect(x0 + w * 0.2, q, w * 0.5, 1);
    };
    const paint = () => {
      raf.current = 0;
      let busy = false;
      lift.current = lift.current.map((v, i) => {
        const goal = i === at ? 1 : 0, n = still() || Math.abs(goal - v) < 0.01 ? goal : v + (goal - v) * 0.22;
        if (n !== goal) busy = true;
        return n;
      });
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      ROWS.forEach((r, i) => lift.current[i] < 0.02 && thread(r, i));
      const pick = W < 560 ? 8 : 10;
      ROWS.forEach((r) => {
        const [x, y] = spot(r);
        for (let k = (r.wk % 2) * pick; k < bandH - 3; k += pick * 2) {
          g.fillStyle = 'rgb(60 25 30 / .25)'; g.fillRect(x, y + k + 1, step, pick * 0.62);
          g.fillStyle = '#f5ecda'; g.fillRect(x, y + k, step, pick * 0.5);
        }
      });
      ROWS.forEach((r, i) => lift.current[i] >= 0.02 && thread(r, i));
      if (busy) raf.current = requestAnimationFrame(paint);
    };
    paint();
    return () => cancelAnimationFrame(raf.current);
  }, [W, H, at]);

  // A quick sideways swipe would count as a fling and swallow the next tap. Up and down still scrolls the page.
  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    let from;
    const start = (e) => { from = e.touches[0]; };
    const move = (e) => { const t = e.touches[0]; if (e.cancelable && Math.abs(t.clientX - from.clientX) > Math.abs(t.clientY - from.clientY)) e.preventDefault(); };
    cv.addEventListener('touchstart', start, { passive: true });
    cv.addEventListener('touchmove', move, { passive: false });
    return () => { cv.removeEventListener('touchstart', start); cv.removeEventListener('touchmove', move); };
  }, [W > 0]);

  const pickAt = (e) => {
    const r = canvas.current.getBoundingClientRect();
    const yr = YEARS[e.clientY - r.top < bandH + gap * 1.2 ? 0 : 1];
    const wk = Math.max(1, Math.min(52, Math.floor((e.clientX - r.left - left) / step) + 1));
    const near = ROWS.map((x, i) => [x.yr === yr ? Math.abs(x.wk - wk) : 99, i]).sort((a, b) => a[0] - b[0])[0][1];
    setAt(near);
  };
  const go = (d) => setAt((i) => Math.max(0, Math.min(98, i + d)));
  const r = ROWS[at];
  const ly = ROWS.find((x) => x.yr === r.yr - 1 && x.wk === r.wk);
  const vs = ly && r.sales / ly.sales - 1;
  const date = `${weekStart(r.yr, r.wk)} ${r.yr}`;
  return (
    <div className="tool">
      <p className="say">Two years of real trading. One thread is one week, and the deeper the dye, the more it sold. Run a finger or the cursor across.</p>
      <div className="loom" ref={box} style={{ height: H }}>
        {W > 0 && (
          <>
            <canvas
              ref={canvas} style={{ width: W, height: H }} tabIndex={0} role="slider" aria-label="Trading week" aria-valuemin={1} aria-valuemax={99} aria-valuenow={at + 1} aria-valuetext={`Week of ${date}, ${gbp(r.sales)}`}
              onPointerMove={(e) => (e.pointerType === 'mouse' || e.buttons) && pickAt(e)} onPointerDown={pickAt}
              onKeyDown={(e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 4, PageDown: -4, Home: -98, End: 98 }[e.key]; if (d) { e.preventDefault(); go(d); } }}
            />
            {YEARS.map((y, i) => <b key={y} className="loom-year" style={{ top: i * (bandH + gap) - 2 }}>{y}</b>)}
          </>
        )}
      </div>
      <section className="week-tag" aria-live="polite">
        <div className="week-main"><h3>Week of {date}</h3><b>{gbp(r.sales)}</b><p>{vs == null ? (r.yr === 2010 ? 'the first year, so nothing to compare' : 'no trading that week last year') : `${vs >= 0 ? 'up' : 'down'} ${Math.abs(vs * 100).toFixed(1)}% on last year`}</p></div>
        <dl>
          {[['Orders', num(r.orders)], ['Average order', gbp(r.sales / r.orders)], ['Pieces an order', num(r.units / r.orders)], ['Average price', `£${(r.sales / r.units).toFixed(2)}`]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
        </dl>
      </section>
      <div className="under">
        <div className="acts"><button type="button" className="btn quiet" onClick={() => go(-1)} disabled={at === 0}>Week before</button><button type="button" className="btn quiet" onClick={() => go(1)} disabled={at === 98}>Week after</button></div>
        <div className="acts"><button type="button" className="btn quiet" onClick={() => setAt(best)}>Biggest week</button><button type="button" className="btn quiet" onClick={() => setAt(worst)}>Quietest week</button></div>
      </div>
      <p className="credit">{r.yr === 2011 && r.wk === 3 ? 'Careful: this week includes one £77,184 order that was cancelled the same day. ' : ''}Real data: UCI Online Retail II by Daqing Chen, CC BY 4.0. Wholesale customers, so orders are large. Sales before returns.</p>
    </div>
  );
}
