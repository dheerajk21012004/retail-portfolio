import { useState } from 'react';
import { LOOKS } from '../lib/looks';
import { upt } from '../lib/shop';
import { cloth } from '../lib/weaves';
import { Figure } from '../ui';

export default function Outfit() {
  const [look, setLook] = useState(0);
  const [bags, setBags] = useState(() => LOOKS.map(() => []));
  const l = LOOKS[look];
  const bag = bags[look];
  const whole = bag.length === l.pieces.length;
  const src = `${import.meta.env.BASE_URL}looks/${l.id}.webp`;
  const toggle = (i) => setBags(bags.map((b, k) => (k !== look ? b : b.includes(i) ? b.filter((x) => x !== i) : [...b, i])));
  const sales = bags.filter((b) => b.length).length;
  const pieces = bags.flat().length;
  return (
    <div className="tool">
      <p className="say">These are my clothes. Each photo is one customer. Tap a piece to sell it, and watch UPT, the pieces in each bag, go up.</p>
      <div className="dress">
        <div className="photo">
          <img src={src} alt={`Dheeraj wearing ${l.pieces.map((p) => p[0].toLowerCase()).join(', ')}`} width="720" height="960" data-whole={whole || undefined} />
          <svg key={l.id} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {l.pieces.map(([name, d], i) => (
              <g key={name} data-on={bag.includes(i) || undefined} data-whole={whole || undefined} onClick={() => toggle(i)}>
                <clipPath id={`cut${i}`}><path d={d} /></clipPath>
                <image href={src} width="100" height="100" preserveAspectRatio="none" clipPath={`url(#cut${i})`} />
                <path className="tack" d={d} vectorEffect="non-scaling-stroke" />
              </g>
            ))}
          </svg>
        </div>
        <div className="dress-side">
          <h3>{l.name}</h3>
          <div className="choices">
            {l.pieces.map(([name], i) => <button key={name} type="button" className="btn quiet patch" aria-pressed={bag.includes(i)} onClick={() => toggle(i)}>{name}</button>)}
          </div>
          <div className="figs three">
            <Figure label="UPT" value={upt(bags)} decimals={2} tone={pieces > sales ? 'good' : undefined} />
            <Figure label="Pieces" value={pieces} />
            <Figure label="Customers" value={sales} />
          </div>
          <div className="quilt" role="img" aria-label={`${pieces} pieces sold to ${sales} customers`}>
            {bags.map((b, k) => <div key={k}>{LOOKS[k].pieces.map((_, n) => <i key={n} data-on={n < b.length || undefined} style={n < b.length ? cloth(['houndstooth', 'corduroy', 'herringbone', 'patchwork', 'seersucker'][k]) : undefined} />)}</div>)}
          </div>
          <p className="verdict" aria-live="polite">{whole ? 'The whole look, in one bag.' : bag.length === 1 ? 'One piece sold. What goes with it?' : bag.length ? `${l.pieces.length - bag.length} more to finish the look.` : 'Start with the piece you notice first.'}</p>
          <div className="acts">
            <button type="button" className="btn" onClick={() => setLook((look + 1) % LOOKS.length)}>Next customer</button>
            <button type="button" className="btn quiet" disabled={!pieces} onClick={() => setBags(LOOKS.map(() => []))}>Empty the bags</button>
          </div>
        </div>
      </div>
      <p className="credit">Photos of me in my own clothes. The customers are sample data.</p>
    </div>
  );
}
