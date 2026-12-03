import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { animate } from 'animejs';
import { still } from '../lib/data';

export const THREAD = { known: '#1f4437', you: '#742a3c', me: '#6b4a96', sold: '#33201b' };
const MAX = 450000;
const PLAIN = ['#bfc693', '#6f7d4c'];
const PILE = { known: ['#2c5b4a', '#173528'], you: ['#8d3a4e', '#581c2c'], me: ['#7f5cab', '#4f3474'], off: ['#adb57f', '#808a58'] };

const mix = (a, b, k) => `color-mix(in srgb, ${a}, ${b} ${k * 100}%)`;
// One rib of corduroy, w by h screen pixels, kept so each redraw is only a few drawImage calls.
const kept = new Map();
function rib(name, w, h, dpr) {
  const key = [name, w.toFixed(2), h, dpr].join();
  if (!kept.has(key)) {
    if (kept.size > 60) kept.clear();
    const [lit, groove] = name === 'plain' ? PLAIN : PILE[name];
    const c = document.createElement('canvas');
    c.width = Math.ceil(w * dpr);
    c.height = Math.ceil(h * dpr);
    const g = c.getContext('2d');
    g.fillStyle = groove;
    g.fillRect(0, 0, c.width, c.height);
    const gap = Math.max(dpr, c.width * 0.1);
    const s = g.createLinearGradient(0, 0, c.width - gap, 0);
    s.addColorStop(0, mix(lit, groove, 0.5)); s.addColorStop(0.3, lit); s.addColorStop(0.6, lit); s.addColorStop(1, mix(lit, groove, 0.62));
    g.fillStyle = s;
    g.fillRect(0, 0, c.width - gap, c.height);
    for (let i = 0; i < (c.width * c.height) / 18; i++) {
      g.fillStyle = i % 2 ? 'rgb(255 255 255 / .1)' : 'rgb(20 10 10 / .11)';
      g.fillRect(Math.random() * c.width, Math.random() * c.height, 1.4 * dpr, 0.8 * dpr);
    }
    kept.set(key, c);
  }
  return kept.get(key);
}

// A line sewn across the ribs, left to right.
function Sewn({ points, colour, show, label }) {
  const id = useId();
  const mask = useRef(null);
  const d = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
  useEffect(() => {
    if (!show || still()) return;
    const a = animate(mask.current, { strokeDashoffset: [1, 0], duration: 1500, ease: 'inOutSine' });
    return () => a.cancel();
  }, [show]);
  if (!show || points.length < 2) return null;
  return (
    <g role="img" aria-label={label}>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="-20" width="2000" height="700"><path ref={mask} d={d} pathLength="1" strokeDasharray="1.02" fill="none" stroke="#fff" strokeWidth="22" /></mask>
      <g mask={`url(#${id})`} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="9 6">
        <path d={d} stroke="#fff8ea" strokeWidth="7.5" />
        <path d={d} stroke={colour} strokeWidth="3.8" />
      </g>
    </g>
  );
}

// Every rib is a week. `bars` gives each week its height and colour; `sewn` are the stitched lines.
export default function Corduroy({ tall = 0.46, from, bars, sewn = [], cut, months, dates, focusWeek, draw, caption }) {
  const box = useRef(null);
  const canvas = useRef(null);
  const now = useRef([]);
  const raf = useRef(0);
  const [W, setW] = useState(0);
  const H = Math.round(Math.max(190, Math.min(400, innerHeight * 0.42, W * tall)));
  const left = W < 520 ? 45 : 50;
  const n = bars.length;
  const step = (W - left) / (n - from + 1);
  const x = (w) => left + (w - from) * step;
  const y = (v) => 14 + (1 - v / MAX) * (H - 14);

  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!W) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const c = canvas.current;
    if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = W * dpr; c.height = H * dpr; }
    const g = c.getContext('2d');
    const paint = () => {
      raf.current = 0;
      let busy = false;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      const base = rib('plain', step, H, dpr);
      for (let w = from; w <= n; w++) {
        const b = bars[w - 1];
        const goal = b?.value ?? 0;
        const was = now.current[w] ?? goal;
        const v = still() || Math.abs(goal - was) < 900 ? goal : was + (goal - was) * 0.28;
        now.current[w] = v;
        if (v !== goal) busy = true;
        const px = Math.round(x(w) * dpr);
        const wide = Math.round(x(w + 1) * dpr) - px;
        g.drawImage(base, px, 0, wide, c.height);
        if (v > 0) {
          const top = Math.round(y(v) * dpr);
          const pile = rib(b?.kind ?? 'known', step, H, dpr);
          g.drawImage(pile, 0, top, pile.width, pile.height - top, px, top, wide, c.height - top);
          g.fillStyle = PILE[b?.kind ?? 'known'][0];
          for (let i = 0; i < wide * 0.9; i += 2 * dpr) g.fillRect(px + i, top - ((i * 7 + w * 13) % 5) * dpr * 0.6, 1.2 * dpr, 3.4 * dpr); // brushed up tips
        }
      }
      if (busy) raf.current = requestAnimationFrame(paint);
    };
    paint();
    return () => cancelAnimationFrame(raf.current);
  }, [bars, W, H, from, step]);

  const zone = draw && { left: x(cut + 1), width: x(n + 1) - x(cut + 1) };
  return (
    <div className="cord" ref={box} style={{ height: H + 26 }}>
      {W > 0 && (
        <>
          <canvas ref={canvas} style={{ width: W, height: H }} role="img" aria-label={caption} />
          <svg width={W} height={H + 26} aria-hidden="true">
            {[1, 2, 3, 4].map((t) => (
              <g key={t}>
                <line x1={left} x2={W} y1={y(t * 1e5)} y2={y(t * 1e5)} stroke="#fffaf0" strokeOpacity=".75" strokeDasharray="2 7" strokeWidth="1.6" strokeLinecap="round" />
                <text x={left - 7} y={y(t * 1e5) + 5} textAnchor="end">£{t}00k</text>
              </g>
            ))}
            {months.filter(([w]) => w >= from).map(([w, m]) => <text key={m} x={x(w) + 2} y={H + 20}>{m}</text>)}
            {focusWeek >= from && <rect x={x(focusWeek) - 1} y="2" width={step + 1} height={H - 4} fill="none" stroke="#fff8ea" strokeWidth="3" rx="4" />}
            {zone && <rect x={zone.left + 1.5} y="3" width={zone.width - 4} height={H - 6} rx="6" fill="none" stroke={THREAD.you} strokeWidth="2.4" strokeDasharray="8 6" strokeLinecap="round" />}
            {sewn.map((s) => <Sewn key={s.name} {...s} label={s.name} points={s.values.map((v, i) => [x(s.start + i) + step / 2, y(v)])} />)}
          </svg>
          {zone && <Zone {...draw} zone={zone} H={H} y={y} cut={cut} count={n - cut} dates={dates} />}
        </>
      )}
    </div>
  );
}

// The weeks you can draw. One drag covers them all; with a keyboard each week is its own slider.
function Zone({ zone, H, guess, onBrush, onSet, cut, count, dates, start }) {
  const el = useRef(null);
  const last = useRef(null);
  const weeks = useRef([]);
  const [at, setAt] = useState(0);
  // A quick swipe would otherwise count as a fling, and the browser spends the next tap on stopping it.
  useEffect(() => {
    const keep = (e) => e.preventDefault();
    const z = el.current;
    z.addEventListener('touchstart', keep, { passive: false });
    return () => z.removeEventListener('touchstart', keep);
  }, []);
  const move = (e) => {
    const r = el.current.getBoundingClientRect();
    const i = Math.max(0, Math.min(count - 1, Math.floor(((e.clientX - r.left) / r.width) * count)));
    const value = Math.round(Math.max(0, Math.min(MAX, (1 - (e.clientY - r.top - 14) / (H - 14)) * MAX)));
    const prev = last.current;
    last.current = { i, value };
    onBrush(prev, i, value);
  };
  const key = (e, i) => {
    const go = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    const change = { ArrowUp: 10000, ArrowDown: -10000, PageUp: 50000, PageDown: -50000 }[e.key];
    if (!go && !change) return;
    e.preventDefault();
    const value = guess[i] ?? guess[i - 1] ?? start;
    if (change) return onSet(i, Math.max(0, Math.min(MAX, Math.round(value / 10000) * 10000 + change)));
    if (guess[i] == null) onSet(i, value);
    const j = Math.max(0, Math.min(count - 1, i + go));
    if (guess[j] == null) onSet(j, value);
    setAt(j);
    weeks.current[j].focus();
  };
  return (
    <div
      ref={el} className="zone" style={{ left: zone.left, width: zone.width, height: H }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = null; move(e); }}
      onPointerMove={(e) => last.current && move(e)}
      onPointerUp={() => { last.current = null; }}
      onPointerCancel={() => { last.current = null; }}
    >
      {guess.every((v) => v == null) && <span className="zone-hint">Brush<br />here</span>}
      {guess.map((v, i) => (
        <div
          key={i} ref={(n) => { weeks.current[i] = n; }} className="zone-week" style={{ width: `${100 / count}%` }}
          role="slider" aria-orientation="vertical" tabIndex={i === at ? 0 : -1} aria-label={`Week of ${dates[i]}`}
          aria-valuemin={0} aria-valuemax={MAX} aria-valuenow={v ?? 0} aria-valuetext={v == null ? 'not drawn yet' : `£${Math.round(v / 1000)} thousand`}
          onKeyDown={(e) => key(e, i)} onFocus={() => setAt(i)}
        />
      ))}
    </div>
  );
}
