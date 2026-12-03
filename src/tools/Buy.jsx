import { useState } from 'react';
import c from '../case.json';
import { buy } from '../lib/shop';
import { weekStart } from '../lib/plan';
import { cloth } from '../lib/weaves';
import { AdaptiveSlider } from '../vendor/watermelon';
import { Figure, num } from '../ui';

const h = c.hero;
const DATES = h.weeks.map((w) => weekStart(2011, w));
const ALL = h.forecast.reduce((a, b) => a + b, 0);
const TOP = Math.max(...h.forecast) * 1.4;

export default function Buy() {
  const [units, setUnits] = useState(8800);
  const [lift, setLift] = useState(0);
  const r = buy(units, h.forecast, lift / 100, h.price);
  return (
    <div className="tool">
      <p className="say">{h.name}, £{h.price.toFixed(2)}. It was on more orders than any other line that autumn. How many would you buy for the eleven weeks from {DATES[0]}?</p>
      <div className="buying">
        <div className="buying-in">
          <AdaptiveSlider label="Units to buy" shown={num(units)} value={units} min={0} max={20000} step={200} onChange={setUnits} weave="herringbone" />
          <AdaptiveSlider label="Promotion uplift" shown={`${lift}%`} value={lift} min={0} max={40} step={5} onChange={setLift} weave="herringbone" />
          <div className="figs">
            <Figure label="Weeks of cover" value={r.cover} decimals={1} />
            <Figure label="Sell through" value={r.through * 100} decimals={1} suffix="%" />
            <Figure label="Sales lost" value={r.lost} prefix="£" tone={r.lost > 1 ? 'poor' : 'good'} />
            <Figure label="Left over" value={r.left} prefix="£" tone={r.left > units * h.price * 0.15 ? 'poor' : undefined} />
          </div>
        </div>
        <div className="weeks-view" role="img" aria-label={r.out < 0 ? 'Stock lasts to mid December' : `Stock runs out in the week of ${DATES[r.out]}`}>
          <h3>Wanted each week</h3>
          <div className="bars">
            {r.wanted.map((w, i) => (
              <div key={i} className="bar">
                <span className="bar-missed" style={{ height: `${(w / TOP) * 100}%` }}><i style={{ ...cloth('herringbone'), height: `${(r.sold[i] / w) * 100 || 0}%` }} /></span>
              </div>
            ))}
          </div>
          <h3>Stock left at the end of it</h3>
          <div className="bars low">
            {r.leftAfter.map((s, i) => <div key={i} className="bar"><i style={{ ...cloth('corduroy'), height: `${(s / Math.max(units, 1)) * 100}%` }} /></div>)}
          </div>
          <div className="bar-dates">{DATES.map((d, i) => <span key={d}>{i % 2 ? '' : d}</span>)}</div>
        </div>
      </div>
      <p className="verdict" aria-live="polite">
        {r.out < 0 ? (r.left > units * h.price * 0.15 ? 'Never sells out, but January will be full of paper chains.' : 'That lands it: stock for everyone, and little left.') : `Sells out in the week of ${DATES[r.out]}. Dashed boxes are customers you turned away.`}
      </p>
      <p className="credit">Real data: UCI Online Retail II by Daqing Chen, CC BY 4.0. Forecast of {num(ALL)} units is last year’s weeks at this year’s level. The uplift is yours to imagine.</p>
    </div>
  );
}
