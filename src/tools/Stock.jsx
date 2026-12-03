import { useEffect, useMemo, useState } from 'react';
import { BY_RATE, DELIVERY, EVEN, PRICE, sellThrough, SIZES, STORES, WEEKS } from '../lib/shop';
import { still } from '../lib/data';
import { cloth } from '../lib/weaves';
import { PopStepper } from '../vendor/watermelon';
import RubberSegment from '../vendor/reactbits/RubberSegment';
import { Figure, gbp, Sample } from '../ui';

const MINE = sellThrough(BY_RATE, true);
const FLAT = sellThrough(EVEN, false);
const total = (f, what) => f[what].flat().reduce((a, b) => a + b, 0);

export default function Stock() {
  const [split, setSplit] = useState([0, 0, 0, 0]);
  const [own, setOwn] = useState('pack');
  const [week, setWeek] = useState(null); // null: still packing
  const [going, setGoing] = useState(false);
  const van = DELIVERY - split.reduce((a, b) => a + b, 0);
  const run = useMemo(() => sellThrough(split, own === 'own'), [split, own]);
  const playing = week !== null;
  const over = week === WEEKS;
  const frame = run.frames[week ?? 0];
  const tallest = Math.max(40, ...run.sent.flat());
  useEffect(() => {
    if (!going || !playing || over) return;
    const t = setTimeout(() => setWeek(week + 1), still() ? 0 : 950);
    return () => clearTimeout(t);
  }, [going, week]);
  const repack = () => { setWeek(null); setGoing(false); };
  return (
    <div className="tool">
      <p className="say" aria-live="polite">
        {over ? 'Six weeks later.' : playing ? `Week ${week} of ${WEEKS}` : van ? `${DELIVERY} shirts are on the van. Share them between four shops, then press play.` : 'All packed. Press play and watch six weeks go by.'}
      </p>
      <div className="stock-bar">
        <div className="van"><b>{playing ? total(frame, 'left') : van}</b> {playing ? 'shirts still on the rails' : 'left on the van'}</div>
        <RubberSegment aria-label="Size mix" size="lg" radius={10} trackColor="#cfe0dc" thumbColor="#2c5f5b" textColor="#2c5f5b" activeTextColor="#fffaf0" disabled={playing}
          items={[{ value: 'pack', label: 'Same sizes' }, { value: 'own', label: 'Each shop’s sizes' }]} value={own} onChange={setOwn} />
      </div>
      <ul className="shops">
        {STORES.map((s, i) => (
          <li key={s.name}>
            <h3>{s.name}</h3>
            <p>sold {s.rate} last week</p>
            <div className="rail" role="img" aria-label={`${s.name}: ${SIZES.map((z, k) => `${frame.left[i][k]} ${z}${playing && frame.missed[i][k] ? ', ran out' : ''}`).join(', ')}`}>
              {SIZES.map((z, k) => (
                <div key={z} className="size" data-out={(playing && frame.missed[i][k] > 0) || undefined}>
                  <span className="size-box"><i style={{ ...cloth('seersucker'), height: `${(frame.left[i][k] / tallest) * 100}%` }} /></span>
                  <b>{z}</b><small>{frame.left[i][k]}</small>
                </div>
              ))}
            </div>
            {playing
              ? <p className="missed" data-some={frame.missed[i].some(Boolean) || undefined}>{frame.missed[i].reduce((a, b) => a + b, 0)} sales lost</p>
              : <PopStepper label={s.name} value={split[i]} step={20} max={split[i] + van} onChange={(v) => setSplit(split.map((x, k) => (k === i ? v : x)))} />}
          </li>
        ))}
      </ul>
      <div className="under">
        <div className="acts">
          {!playing && <><button type="button" className="btn quiet" onClick={() => setSplit([...EVEN])}>Share evenly</button><button type="button" className="btn quiet" onClick={() => setSplit([...BY_RATE])}>Share by last week’s sales</button></>}
          {playing && <button type="button" className="btn quiet" onClick={repack}>Pack it again</button>}
        </div>
        <div className="acts">
          {playing && !over && <button type="button" className="btn quiet" onClick={() => setGoing(!going)}>{going ? 'Pause' : 'Carry on'}</button>}
          {!playing && <button type="button" className="btn" disabled={van > 0} onClick={() => { setWeek(0); setGoing(true); }}>Play six weeks</button>}
        </div>
      </div>
      {over && (
        <section className="result wide" aria-live="polite">
          <Figure label="Sales lost" value={run.missed} tone={run.missed <= MINE.missed ? 'good' : 'poor'} />
          <Figure label="Sizes that ran out" value={run.gaps} />
          <Figure label="Left over" value={run.left} />
          <p>
            <b>{run.missed <= MINE.missed ? 'As good as mine, or better.' : `That is ${gbp(run.missed * PRICE)} of sales missed at £${PRICE} a shirt.`}</b>{' '}
            I would share by last week’s sales and each shop’s own sizes: {MINE.missed} lost. An even split with the same sizes loses {FLAT.missed}.
          </p>
        </section>
      )}
      <Sample />
    </div>
  );
}
