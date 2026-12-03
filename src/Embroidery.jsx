import { useEffect, useRef } from 'react';
import { animate } from 'animejs';
import { still } from './lib/data';

// Text sewn in satin stitch: the letters are filled with slanted threads, laid one after another by a needle.
const SLANT = -1.12; // radians, the angle of the thread
const tone = (hex, k) => `rgb(${[1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k)))).join(' ')})`;

// words: [text, line number], each sewn in its own colour
function stitches(words, size, W, H, dpr) {
  const out = [];
  words.forEach(([text, line, before], row) => {
  const c = document.createElement('canvas');
  c.width = W * dpr;
  c.height = H * dpr;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.scale(dpr, dpr);
  g.font = `${size}px Shrikhand`;
  g.fillText(text, size * 0.04 + g.measureText(before).width, size * (0.86 + line * 0.98));
  const px = g.getImageData(0, 0, c.width, c.height).data;
  const ink = (x, y) => x >= 0 && y >= 0 && x < W && y < H && px[(Math.floor(y * dpr) * c.width + Math.floor(x * dpr)) * 4 + 3] > 120;
  const gap = Math.max(1.35, size / 82);
  const longest = size * 0.42; // long enough to cross most strokes in one go, as satin stitch does
  const dx = Math.cos(SLANT), dy = Math.sin(SLANT); // along the thread, upwards
  {
    const top = line * size * 0.98, bottom = top + size * 1.16;
    const run = (bottom - top) / -dy;
    for (let s = -run * dx; s < W; s += gap / -dy) {
      let from = null;
      for (let t = 0; t <= run; t += 0.6) {
        const x = s + dx * t, y = bottom + dy * t;
        const inside = ink(x, y) && t < run - 0.7;
        if (inside && from === null) from = t;
        if (!inside && from !== null) {
          const n = Math.ceil((t - from) / longest);
          for (let q = 0; q < n; q++) {
            const a = from + ((t - from) * q) / n, b = from + ((t - from) * (q + 1)) / n;
            out.push([s + dx * a, bottom + dy * a, s + dx * b, bottom + dy * b, row]);
          }
          from = null;
        }
      }
    }
  }
  });
  // sew a letter's width at a time, left to right, one line of text after the other
  return out.sort((a, b) => a[4] - b[4] || a[0] - b[0]);
}

export default function Embroidery({ lines, colours, className, onSized }) {
  const box = useRef(null);
  const canvas = useRef(null);
  const needle = useRef(null);
  const key = lines.join('|');
  useEffect(() => {
    let sewing = null;
    let width = 0;
    let gone = false;
    let sewn = false;
    const build = () => {
      const W = box.current.clientWidth;
      if (gone || !W || Math.abs(W - width) < 1) return;
      width = W;
      sewing?.cancel();
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const probe = document.createElement('canvas').getContext('2d');
      probe.font = '100px Shrikhand';
      const size = Math.min(190, (W / (Math.max(...lines.map((l) => probe.measureText(l).width)) + 12)) * 100);
      const H = size * (lines.length * 0.98 + 0.2);
      const c = canvas.current;
      c.width = W * dpr;
      c.height = H * dpr;
      c.style.height = `${H}px`;
      const g = c.getContext('2d');
      g.scale(dpr, dpr);
      g.lineCap = 'round';
      const words = lines.flatMap((l, i) => l.split(' ').map((w, k, all) => [w, i, k ? all.slice(0, k).join(' ') + ' ' : '']));
      onSized?.();
      const list = stitches(words, size, W, H, dpr);
      const thick = Math.max(1.5, size / 66);
      const lay = ([x0, y0, x1, y1, row], i) => {
        const col = colours[row % colours.length];
        const v = 0.93 + 0.12 * (((i * 7919) % 97) / 97);
        g.strokeStyle = 'rgb(59 33 28 / .16)';
        g.lineWidth = thick + 0.8;
        g.beginPath(); g.moveTo(x0 + 1, y0 + 1.6); g.lineTo(x1 + 1, y1 + 1.6); g.stroke();
        g.strokeStyle = tone(col, 0.8 * v);
        g.lineWidth = thick;
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
        g.strokeStyle = tone(col, 1.22 * v); // the sheen along the middle of each thread
        g.lineWidth = thick * 0.5;
        g.beginPath(); g.moveTo(x0 + (x1 - x0) * 0.2, y0 + (y1 - y0) * 0.2); g.lineTo(x0 + (x1 - x0) * 0.76, y0 + (y1 - y0) * 0.76); g.stroke();
      };
      let done = 0;
      const upTo = (n) => { for (; done < n; done++) lay(list[done], done); };
      if (still() || sewn) { upTo(list.length); return; }
      const state = { n: 0 };
      needle.current.style.opacity = 1;
      sewing = animate(state, {
        n: list.length,
        duration: 2600,
        delay: 250,
        ease: 'inOutSine',
        onUpdate: () => {
          upTo(Math.round(state.n));
          const s = list[Math.max(0, done - 1)];
          needle.current.style.transform = `translate(${s[2]}px, ${s[3]}px)`;
        },
        onComplete: () => { sewn = true; needle.current && (needle.current.style.opacity = 0); },
      });
    };
    const ro = new ResizeObserver(build);
    document.fonts.load('100px Shrikhand', key).then(() => !gone && ro.observe(box.current));
    return () => { gone = true; ro.disconnect(); sewing?.cancel(); };
  }, [key]);
  return (
    <div ref={box} className={className} style={{ position: 'relative' }} aria-hidden="true">
      <canvas ref={canvas} style={{ display: 'block', width: '100%' }} />
      <svg ref={needle} className="needle" viewBox="0 0 40 60" width="40" height="60">
        <path d="M1 59L27 8Q31 1 33 4Q34 7 30 11Z" fill="#8d8794" stroke="#3b211c" strokeWidth="1" />
        <path d="M30 6C38 14 30 24 39 36" fill="none" stroke={colours[0]} strokeWidth="1.8" />
      </svg>
    </div>
  );
}
