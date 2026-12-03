import { useEffect, useRef, useState } from 'react';
import { createTimeline } from 'animejs';
import { cloth, tile, CLOTHS } from './lib/weaves';
import { still } from './lib/data';
import { hang } from './vendor/kokonut/drape';

// A swatch unfolds like a folded length of cloth: the middle, then the sides, then the top and bottom.
export default function OpenCloth({ swatch, from, leaving, onClose, onGone, children }) {
  const dialog = useRef(null);
  const folds = useRef(null);
  const canvas = useRef(null);
  const title = useRef(null);
  const line = useRef(null);
  const [spread, setSpread] = useState(still);
  const look = cloth(swatch.cloth);
  const [vw, vh] = [innerWidth, innerHeight];
  const [cw, ch] = [Math.ceil(vw / 3), Math.ceil(vh / 3)];
  const start = from ?? { left: vw / 2 - 90, top: vh / 2 - 150, width: 180, height: 300 };

  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    if (still()) return;
    const q = (s) => folds.current.querySelector(s);
    const tl = createTimeline({ defaults: { ease: 'inOutQuad' }, onComplete: () => setSpread(true) });
    tl.add(folds.current, {
      translateX: [start.left + start.width / 2 - vw / 2, 0],
      translateY: [start.top + start.height / 2 - vh / 2, 0],
      scaleX: [start.width / cw, 1],
      scaleY: [start.height / ch, 1],
      duration: 420,
      ease: 'outQuad',
    }, 0)
      .add(q('.f-left'), { rotateY: [180, 0], duration: 380 }, 300)
      .add(q('.f-right'), { rotateY: [-180, 0], duration: 380 }, 410)
      .add(q('.f-up'), { rotateX: [-180, 0], duration: 400 }, 700)
      .add(q('.f-down'), { rotateX: [180, 0], duration: 400 }, 820)
      .add(folds.current.querySelectorAll('i'), { opacity: [0.2, 0], duration: 420, delay: (_, i) => [0, 300, 410, 700, 820][i] }, 0);
    line.current = tl;
    return () => tl.cancel();
  }, []);

  // once open, the whole sheet hangs behind the tool and moves where you touch it
  useEffect(() => {
    if (!spread || still()) return;
    const rig = hang(canvas.current, dialog.current, () => [{ x: -vw * 0.06, y: -40, w: innerWidth * 1.12, h: innerHeight * 1.16, tex: tile(swatch.cloth), fold: 9, gather: 0.97 }], { wind: 0.35, pink: 0, reach: 130 });
    return () => rig?.destroy();
  }, [spread]);

  useEffect(() => {
    if (!leaving) return;
    if (still() || !line.current) { onGone(); return; }
    setSpread(false);
    const tl = line.current;
    tl.onComplete = () => {};
    const t = setTimeout(onGone, 760); // also covers a tab that stops animating
    tl.speed = 2;
    tl.reverse();
    return () => clearTimeout(t);
  }, [leaving]);

  const at = (x, y) => ({ ...look, backgroundPosition: `${-x}px ${-y}px` });
  return (
    <div ref={dialog} className="open" data-spread={spread || undefined} role="dialog" aria-modal="true" aria-label={swatch.title} style={{ '--deep': CLOTHS[swatch.cloth].deep, '--pale': CLOTHS[swatch.cloth].pale }}>
      {!still() && (
        <div className="folds-view" aria-hidden="true">
          <div className="folds" ref={folds} style={{ '--cw': `${cw}px`, '--ch': `${ch}px` }}>
            <div className="f f-mid" style={at(cw, ch)}><i /></div>
            <div className="f f-left" style={at(0, ch)}><i /></div>
            <div className="f f-right" style={at(cw * 2, ch)}><i /></div>
            <div className="f f-up" style={at(0, 0)}><i /></div>
            <div className="f f-down" style={at(0, ch * 2)}><i /></div>
          </div>
        </div>
      )}
      <div className="open-ground" style={look}><canvas ref={canvas} aria-hidden="true" /></div>
      <div className="open-scroll">
        <div className="open-top">
          <h2 data-sewn={swatch.cloth !== 'corduroy' || undefined} tabIndex={-1} ref={title}>{swatch.title}</h2>
          <button type="button" className="btn" onClick={onClose}>Close</button>
        </div>
        <div className="lining">{children}</div>
      </div>
    </div>
  );
}
