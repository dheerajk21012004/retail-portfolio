// Run: npm test. Checks the maths the visitor sees against the numbers worked out from the raw data.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { brush, buildPlan, forecastError, weekStart } from './src/lib/plan.js';

import * as shop from './src/lib/shop.js';

const c = JSON.parse(fs.readFileSync(new URL('./src/case.json', import.meta.url)));
const p = buildPlan(c);

// the steps shown on the page must land on the published figures
assert.equal(+p.error.toFixed(3), c.wapePlan);
assert.equal(+p.flatError.toFixed(3), c.wapeFlat);
assert.equal(+p.growth.toFixed(2), c.growthToCut);
p.plan.forEach((v, i) => assert(Math.abs(v - c.plan[i]) <= 1, `week ${c.weeks[i]}: ${v} vs ${c.plan[i]}`)); // history is rounded to the pound
assert.deepEqual(p.shape, c.lastYear);
assert.deepEqual(c.history2011.slice(c.cut), c.actual); // the hidden weeks are the ones after the cut off
assert.equal(c.cut + 1, c.weeks[0]);
assert.equal(Math.round(p.missed / p.sold * 1000), Math.round(p.error * 1000));

// scoring
assert.equal(forecastError(c.actual, c.actual), 0);
assert.equal(forecastError([50, 150], [100, 100]), 0.5);

// a fast swipe leaves no gaps, in either direction
const none = Array(5).fill(null);
assert.deepEqual(brush(none, { i: 0, value: 0 }, 4, 400).slice(1), [100, 200, 300, 400]);
assert.deepEqual(brush(none, { i: 4, value: 400 }, 1, 100).slice(1, 4), [100, 200, 300]);
assert.deepEqual(brush(none, null, 2, 7), [null, null, 7, null, null]);

assert.match(weekStart(2011, 36), /^5 Sep/);
assert.equal(weekStart(2010, 45), '8 Nov');

console.log(`plan error ${(p.error * 100).toFixed(1)}%, flat ${(p.flatError * 100).toFixed(1)}%, growth ${p.growth.toFixed(4)}`);

/* ---- shop tools ---- */
const add = (a) => a.reduce((x, y) => x + y, 0);
const near = (a, b, e = 1e-6) => assert(Math.abs(a - b) <= e, `${a} is not ${b}`);

// Monday morning: the planted cause is always the biggest loss, the four parts add up, and only the right fix pays off
for (const cause of shop.ORDER) {
  const w = shop.monday(cause);
  const parts = shop.worth(shop.BEFORE, w);
  const r = shop.ratios(w);
  near(r.traffic * r.conversion * r.upt * r.aur, w.takings, 1e-6 * w.takings);
  near(add(Object.values(parts)), w.takings - shop.BEFORE.takings, 0.01);
  assert.equal(Object.entries(parts).sort((a, b) => a[1] - b[1])[0][0], cause);
  const drop = 1 - w.takings / shop.BEFORE.takings;
  assert(drop > 0.1 && drop < 0.22, `${cause} drop ${drop}`);
  const next = Object.fromEntries(shop.DRIVERS.map((a) => [a, shop.act(w, cause, a).takings]));
  assert.equal(Object.entries(next).sort((a, b) => b[1] - a[1])[0][0], cause);
  console.log('monday', cause, (-drop * 100).toFixed(1) + '%', 'best fix wins back £' + (next[cause] - w.takings));
}

// Send the stock: every piece is accounted for, whatever the split
assert.deepEqual(shop.share(10, [1, 1, 1]), [4, 3, 3]);
assert.equal(add(shop.EVEN), shop.DELIVERY);
assert.equal(add(shop.BY_RATE), shop.DELIVERY);
const demand = shop.sellThrough([1e5, 1e5, 1e5, 1e5], true).sold;
for (const split of [shop.EVEN, shop.BY_RATE, [900, 0, 0, 0], [0, 450, 450, 0]]) for (const own of [true, false]) {
  const s = shop.sellThrough(split, own);
  assert.equal(add(s.sent.flat()), shop.DELIVERY);
  assert.equal(s.sold + s.left, shop.DELIVERY);
  assert.equal(s.sold + s.missed, demand);
  assert.equal(s.frames.length, shop.WEEKS + 1);
  assert(s.frames.every((f) => f.left.flat().every((n) => n >= 0)));
}
const [mine, even, pack] = [shop.sellThrough(shop.BY_RATE, true), shop.sellThrough(shop.EVEN, false), shop.sellThrough(shop.BY_RATE, false)];
assert(mine.missed < pack.missed && pack.missed < even.missed);
console.log('stock: demand', demand, '| lost: mine', mine.missed, 'same sizes', pack.missed, 'even', even.missed);

// Buy it right: matches what the live site shows for 8,800 units and no promotion
const b = shop.buy(8800, c.hero.forecast, 0, c.hero.price);
assert.equal(b.cover.toFixed(1), '7.7');
assert.equal(Math.round(b.lost), 11240);
assert.equal(weekStart(2011, c.hero.weeks[b.out]), '21 Nov');
near(add(b.sold), 8800);
const exact = shop.buy(b.want, c.hero.forecast, 0, 1);
assert.equal(exact.out, -1);
near(exact.lost + exact.left, 0, 1e-6);
assert.equal(shop.buy(0, c.hero.forecast, 0.2, 1).through, 0);
near(shop.buy(1e5, c.hero.forecast, 0.2, 1).want, b.want * 1.2, 1e-6);

// 99 weeks, and the outfit
assert.equal(c.weekTable.length, 99);
assert.equal(shop.upt([]), 0);
assert.equal(shop.upt([[1, 2, 3], [], [1]]), 2);
console.log('all checks pass');
