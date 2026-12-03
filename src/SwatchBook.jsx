import { useEffect, useRef, useState } from 'react';
import { SWATCHES, still } from './lib/data';
import { cloth, tile } from './lib/weaves';
import { hang } from './vendor/kokonut/drape';
import Embroidery from './Embroidery';

export default function SwatchBook({ onOpen, openId, paused }) {
  const root = useRef(null);
  const canvas = useRef(null);
  const tabs = useRef([]);
  const labels = useRef([]);
  const rack = useRef(null);
  const [flat, setFlat] = useState(false); // no WebGL: plain pieces of cloth instead
  const [narrow, setNarrow] = useState(() => matchMedia('(max-width: 720px)').matches);

  useEffect(() => {
    const q = matchMedia('(max-width: 720px)');
    const f = () => setNarrow(q.matches);
    q.addEventListener('change', f);
    return () => q.removeEventListener('change', f);
  }, []);

  useEffect(() => {
    const cloths = () => {
      const o = canvas.current.getBoundingClientRect();
      return tabs.current.map((t, i) => {
        const r = t.getBoundingClientRect();
        return { x: r.left - o.left, y: r.top - o.top + 6, w: r.width, h: r.height - 10, tex: tile(SWATCHES[i].cloth), fold: r.width > 150 ? 7 : 4 };
      });
    };
    // the sewn label rides on the cloth
    const onFrame = (list) => list.forEach((c, i) => {
      const el = labels.current[i];
      if (!el) return;
      const row = Math.round((c.rows - 1) * 0.7), mid = (c.cols - 1) >> 1, reach = Math.max(1, mid >> 1);
      const k = (row * c.cols + mid) * 3, a = k - reach * 3, b = k + reach * 3;
      const p = c.pos, s = 1400 / (1400 + p[k + 2]);
      const tilt = Math.atan2(p[b + 1] - p[a + 1], p[b] - p[a]);
      const turn = Math.atan2(p[b + 2] - p[a + 2], p[b] - p[a]);
      el.style.transform = `translate(-50%, -50%) translate(${(p[k] - c.x - c.w / 2).toFixed(2)}px, ${(p[k + 1] - c.y - c.h * 0.7).toFixed(2)}px) perspective(500px) rotateZ(${tilt.toFixed(3)}rad) rotateY(${(-turn).toFixed(3)}rad) scale(${s.toFixed(3)})`;
    });
    rack.current = hang(canvas.current, root.current, cloths, { wind: 0.5, still: still(), onFrame });
    setFlat(!rack.current);
    return () => rack.current?.destroy();
  }, []);
  useEffect(() => rack.current?.pause(paused), [paused]);

  return (
    <header className="book" ref={root} style={cloth('linen')}>
      <canvas ref={canvas} className="book-canvas" aria-hidden="true" />
      <div className="book-head">
        <h1 className="sr-only">Dheeraj Kodwani</h1>
        <Embroidery className="book-name" lines={narrow ? ['Dheeraj', 'Kodwani'] : ['Dheeraj Kodwani']} colours={['#742a3c', '#1f4437']} onSized={() => rack.current?.remeasure()} />
        <p className="book-line">I learned retail in a family textile shop and on the Primark shop floor. Now I plan it with numbers. <b>Pick a swatch and try my work.</b></p>
        <nav className="book-nav" aria-label="Further down">
          {['Career', 'Contact'].map((n) => <button key={n} type="button" className="btn quiet" onClick={() => { const el = document.getElementById(n.toLowerCase()); el.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' }); el.focus({ preventScroll: true }); }}>{n}</button>)}
        </nav>
      </div>
      <div className="rack">
        {SWATCHES.map((s, i) => (
          <button
            key={s.id}
            type="button"
            ref={(el) => { tabs.current[i] = el; }}
            className="swatch"
            data-open={openId === s.id || undefined}
            style={flat ? cloth(s.cloth) : undefined}
            aria-label={`${s.name}. Open the ${s.cloth} swatch`}
            onFocus={(e) => e.currentTarget.matches(':focus-visible') && rack.current?.nudge(i)}
            onClick={(e) => onOpen(s.id, e.currentTarget.getBoundingClientRect())}
          >
            <span className="woven" ref={(el) => { labels.current[i] = el; }}><b>{s.name}</b><small>{s.cloth}</small></span>
          </button>
        ))}
      </div>
    </header>
  );
}
