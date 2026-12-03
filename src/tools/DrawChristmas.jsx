import { useEffect, useMemo, useRef, useState } from 'react';
import c from '../case.json';
import { brush, buildPlan, forecastError, weekStart } from '../lib/plan';
import { still } from '../lib/data';
import Counter from '../vendor/reactbits/Counter';
import RubberSegment from '../vendor/reactbits/RubberSegment';
import Corduroy, { THREAD } from './Corduroy';

const P = buildPlan(c);
const N = c.weeks.length;
const DATES = c.weeks.map((w) => weekStart(2011, w));
const MONTHS = [[1, 'Jan'], [9, 'Mar'], [18, 'May'], [27, 'Jul'], [36, 'Sep'], [44, 'Nov']];
const known = c.history2011.slice(0, c.cut);
const gbp = (v) => `£${Math.round(v).toLocaleString('en-GB')}`;
const pct = (v) => `${(v * 100).toFixed(1)}%`;
const blank = () => Array(N).fill(null);
const soldLine = { name: 'What really sold', colour: THREAD.sold, values: [known.at(-1), ...c.actual], start: c.cut };
const planLine = { name: 'My plan', colour: THREAD.me, values: [known.at(-1), ...P.plan], start: c.cut };

const Key = ({ items }) => (
  <ul className="key">{items.map(([kind, label]) => <li key={label}><i data-sewn={kind === 'sold' || kind === 'meLine' || undefined} style={{ '--c': THREAD[kind === 'meLine' ? 'me' : kind] }} />{label}</li>)}</ul>
);

function Yours() {
  const [guess, setGuess] = useState(blank);
  const [done, setDone] = useState(false);
  const [hint, setHint] = useState(false);
  const scores = useRef(null);
  useEffect(() => { if (done) scores.current.scrollIntoView({ block: 'nearest', behavior: still() ? 'auto' : 'smooth' }); }, [done]);
  const full = guess.every((v) => v != null);
  const you = done ? forecastError(guess, c.actual) : 0;
  const from = innerWidth < 720 ? 25 : 14;
  const bars = useMemo(() => [...known.map((value) => ({ value, kind: 'known' })), ...guess.map((value) => ({ value, kind: 'you' }))], [guess]);
  const again = () => { setGuess(blank()); setDone(false); };
  return (
    <>
      <p className="say" aria-live="polite">
        {done ? 'The dark thread is what really sold. The purple thread was my plan.' : full ? 'Happy with it? Sew in what really sold.' : `It is 4 September 2011 at a UK gift retailer. Each rib is a week. Brush the last ${N} up to the sales you expect.`}
      </p>
      <Corduroy
        from={from} bars={bars} cut={c.cut} months={MONTHS} dates={DATES}
        caption={`Weekly sales in 2011. ${done ? 'Your forecast, my plan and what really sold are shown.' : `The last ${N} weeks are yours to draw.`}`}
        sewn={[{ name: 'Last year', colour: '#a8502f', values: c.history2010.slice(from - 1, c.cut + N), start: from, show: hint && !done }, { ...planLine, show: done }, { ...soldLine, show: done }]}
        draw={done ? null : { guess, start: known.at(-1), onBrush: (last, i, v) => setGuess((g) => brush(g, last, i, v)), onSet: (i, v) => setGuess((g) => g.map((x, j) => (j === i ? v : x))) }}
      />
      <div className="under">
        <Key items={[['known', 'Sold so far'], ['you', 'Your forecast'], ...(done ? [['sold', 'Really sold'], ['meLine', 'My plan']] : [])]} />
        <div className="acts">
          {!done && <button type="button" className="btn quiet" aria-pressed={hint} onClick={() => setHint(!hint)}>Last year</button>}
          <button type="button" className="btn quiet" onClick={again} disabled={guess.every((v) => v == null)}>{done ? 'Draw again' : 'Clear'}</button>
          {!done && <button type="button" className="btn" disabled={!full} onClick={() => setDone(true)}>Sew it in</button>}
        </div>
      </div>
      {done && (
        <section className="scores" ref={scores} aria-live="polite">
          {[['You', you, 'you'], ['Me', P.error, 'me'], ['Flat plan', P.flatError, 'flat']].map(([who, v, kind]) => (
            <div key={who} data-kind={kind}><h3>{who}</h3><Counter value={+(v * 100).toFixed(1)} decimals={1} suffix="%" fontSize="var(--score)" fontWeight={720} locale="en-GB" fade={0.1} motionBlur={false} /></div>
          ))}
          <p>{you < P.error ? 'You beat me. I would like to hear how.' : you < P.flatError ? 'Better than carrying the summer on. Mine was closer.' : 'Christmas is bigger than it looks from September.'} <span>The figure is how far out each forecast was, in pounds for every £100 sold. Lower is better.</span></p>
        </section>
      )}
    </>
  );
}

// The calculation, run for real one week at a time. Panel adapted from Kokonut UI "AI Code Run"
// by @kokonutui (MIT, https://kokonutui.com): a marker slides to the line that is running, each line fills in
// as it finishes, and it can be run again. Here the lines are plain sums instead of code.
const A = c.cut, B = A * 2, C = B + 7, D = C + N, E = D + N, END = E + 8;
function Mine() {
  const [t, setT] = useState(() => (still() ? END : 0));
  const [going, setGoing] = useState(true);
  const over = t >= END;
  useEffect(() => {
    if (!going || over) return;
    const id = setTimeout(() => setT(t + 1), t < B ? 42 : t < C ? 160 : t < E ? 330 : 120);
    return () => clearTimeout(id);
  }, [t, going, over]);

  const add = (list, n) => list.slice(0, n).reduce((x, y) => x + y, 0);
  const made = Math.max(0, Math.min(N, t - C));
  const checked = Math.max(0, Math.min(N, t - D));
  const i = Math.max(0, made - 1);
  const line = t < A ? 0 : t < B ? 1 : t < C ? 2 : t < D ? 3 : t < E ? 4 : 5;
  const lines = [
    ['Add up 2011 so far', `${Math.min(t, A)} weeks`, gbp(add(c.history2011, Math.min(t, A)))],
    ['Same weeks of 2010', `${Math.max(0, Math.min(t - A, A))} weeks`, t > A ? gbp(add(c.history2010, Math.min(t - A, A))) : ''],
    ['Divide one by the other', 'this year’s level', t > B ? P.growth.toFixed(4) : ''],
    ['Last year’s week × that level', made ? `${DATES[i]}: ${gbp(P.shape[i])} × ${P.growth.toFixed(4)}` : `${N} weeks`, made ? gbp(P.plan[i]) : ''],
    ['Add up my misses', checked ? `${gbp(add(P.misses, checked))} out of ${gbp(add(c.actual, checked))}` : 'against what sold', checked ? pct(add(P.misses, checked) / add(c.actual, checked)) : ''],
    ['Same check on a flat plan', `${gbp(c.flat)} every week`, t > E ? pct(P.flatError) : ''],
  ];
  const bars = useMemo(() => [
    ...known.map((v, k) => (t < A ? { value: v, kind: k < t ? 'known' : 'off' } : t < B ? { value: c.history2010[k], kind: k < t - A ? 'known' : 'off' } : { value: v, kind: 'known' })),
    ...P.plan.map((v, k) => ({ value: k < made ? v : null, kind: 'me' })),
  ], [t]);
  const focus = over ? 0 : t < A ? t + 1 : t < B ? t - A + 1 : t >= C && t < D ? c.cut + Math.max(1, made) : t >= D && t < E ? c.cut + Math.max(1, checked) : 0;
  return (
    <>
      <p className="say">Last year already knew when Christmas arrives. I kept its shape and set it to this year’s level.</p>
      <div className="bench">
      <Corduroy tall={innerWidth < 720 ? 0.5 : 0.62} from={innerWidth < 720 && t >= B ? 25 : 1} bars={bars} cut={c.cut} months={MONTHS} dates={DATES} focusWeek={focus} caption="Weekly sales, with my plan added one week at a time" sewn={[{ ...soldLine, show: t >= D }]} />
      <ol className="sums" style={{ '--at': line }} data-over={over || undefined}>
        {lines.map(([what, detail, out], k) => (
          <li key={what} data-now={(k === line && !over) || undefined} data-todo={(k > line && !over) || undefined}><b>{what}</b><span>{detail}</span><output>{out}</output></li>
        ))}
      </ol>
      </div>
      <div className="under">
        <Key items={[['known', t >= A && t < B ? '2010' : '2011 so far'], ['me', 'My plan'], ['sold', 'Really sold']]} />
        <div className="acts">
          {over
            ? <button type="button" className="btn quiet" onClick={() => { setT(0); setGoing(true); }}>Run again</button>
            : <><button type="button" className="btn quiet" onClick={() => setGoing(!going)}>{going ? 'Pause' : 'Carry on'}</button><button type="button" className="btn quiet" onClick={() => setT(END)}>Skip to the end</button></>}
        </div>
      </div>
    </>
  );
}

export default function DrawChristmas() {
  const [tab, setTab] = useState('yours');
  return (
    <div className="tool">
      <RubberSegment
        aria-label="Choose a view" size="lg" radius={10} trackColor="#d5dbb2" thumbColor="#1f4437" textColor="#1f4437" activeTextColor="#fffaf0"
        items={[{ value: 'yours', label: 'Draw yours' }, { value: 'mine', label: 'How I built mine' }]} value={tab} onChange={setTab}
      />
      {tab === 'yours' ? <Yours /> : <Mine />}
      <p className="credit">Real data: UCI Online Retail II by Daqing Chen, CC BY 4.0. Sales before returns.</p>
    </div>
  );
}
