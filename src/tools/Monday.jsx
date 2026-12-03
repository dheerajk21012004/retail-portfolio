import { useEffect, useState } from 'react';
import { act, BEFORE, DRIVERS, monday, ORDER, ratios, worth } from '../lib/shop';
import { still } from '../lib/data';
import { cloth } from '../lib/weaves';
import { Figure, gbp, num, Sample, useTurn } from '../ui';

const NAMES = { traffic: ['Traffic', 'people through the door'], conversion: ['Conversion', 'how many of them buy'], upt: ['UPT', 'pieces in each bag'], aur: ['AUR', 'average price of a piece'] };
const SHOW = { traffic: num, conversion: (v) => `${(v * 100).toFixed(1)}%`, upt: (v) => v.toFixed(2), aur: (v) => `£${v.toFixed(2)}` };
const HOW = {
  traffic: () => 'counted at the door',
  conversion: (w) => `${num(w.sales)} sales ÷ ${num(w.people)} people`,
  upt: (w) => `${num(w.units)} pieces ÷ ${num(w.sales)} sales`,
  aur: (w) => `${gbp(w.takings)} ÷ ${num(w.units)} pieces`,
};
const WHY = { traffic: 'Fewer people came in.', conversion: 'People came in but left with nothing.', upt: 'People bought fewer pieces each time.', aur: 'Plenty sold, but too cheaply.' };
const ACTIONS = {
  traffic: 'Redress the window and front table',
  conversion: 'Move people from stockroom to shop floor at peak',
  upt: 'Show full outfits and offer the second piece',
  aur: 'Pull back the markdown and lead with full price',
};

export default function Monday() {
  const [turn, again] = useTurn();
  return <Case key={turn} cause={ORDER[turn % ORDER.length]} again={again} />;
}

function Case({ cause, again }) {
  const last = monday(cause);
  const [a, b] = [ratios(BEFORE), ratios(last)];
  const cost = worth(BEFORE, last);
  const biggest = Math.max(...DRIVERS.map((d) => Math.abs(cost[d])));
  const [guess, setGuess] = useState(null);
  const [line, setLine] = useState(0); // the four sums appear one at a time
  const [did, setDid] = useState(null);
  useEffect(() => {
    if (!guess || line >= 4) return;
    if (still()) return setLine(4);
    const t = setTimeout(() => setLine(line + 1), 700);
    return () => clearTimeout(t);
  }, [guess, line]);
  const next = did && act(last, cause, did);
  const gap = BEFORE.takings - last.takings;
  return (
    <div className="tool">
      <p className="say">Last week’s takings fell {Math.abs((last.takings / BEFORE.takings - 1) * 100).toFixed(1)}%. Read the till rolls. What went wrong?</p>
      <div className="case">
        <div className="rolls">
          {[['Week before', BEFORE], ['Last week', last]].map(([h, w]) => (
            <dl className="roll-paper" key={h}>
              <h3>{h}</h3>
              {[['People in', num(w.people)], ['Sales', num(w.sales)], ['Pieces', num(w.units)], ['Takings', gbp(w.takings)]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
          ))}
        </div>
        <ul className="drivers">
          {DRIVERS.map((d, i) => {
            const done = guess && line > i;
            return (
              <li key={d} data-cause={(done && line >= 4 && d === cause) || undefined}>
                <button type="button" className="driver" aria-pressed={guess === d} disabled={Boolean(guess)} onClick={() => setGuess(d)}><b>{NAMES[d][0]}</b><span>{NAMES[d][1]}</span></button>
                <div className="driver-sum" aria-hidden={!done} data-on={done || undefined}>
                  <span>{HOW[d](last)}</span>
                  <b>{SHOW[d](a[d])} to {SHOW[d](b[d])}</b>
                  <em>{cost[d] < 0 ? 'cost' : 'added'} {gbp(Math.abs(cost[d]))}</em>
                  <i style={{ ...cloth('houndstooth'), width: done ? `${(Math.abs(cost[d]) / biggest) * 100}%` : 0 }} />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="after" aria-live="polite">
        {line >= 4 && (
          <>
            <p className="verdict">{guess === cause ? 'You found it.' : `Not quite. It was ${NAMES[cause][0]}.`} {WHY[cause]} What will you do about it?</p>
            <div className="choices">
              {DRIVERS.map((d) => <button key={d} type="button" className="btn quiet" aria-pressed={did === d} onClick={() => setDid(d)}>{ACTIONS[d]}</button>)}
            </div>
          </>
        )}
        {next && (
          <div className="result">
            <Figure label="Next week’s takings" value={next.takings} prefix="£" />
            <Figure label="Of the drop won back" value={((next.takings - last.takings) / gap) * 100} suffix="%" tone={did === cause ? 'good' : 'poor'} />
            <p><b>{did === cause ? 'Right fix for the right problem.' : 'A good idea, for a different problem.'}</b> In real life, changing the displays in my family’s shop lifted sales by around 20%.</p>
            <button type="button" className="btn" onClick={again}>Another Monday</button>
          </div>
        )}
      </div>
      <Sample />
    </div>
  );
}
