// The sums behind the shop tools. No page code in here, so every one can be tested (npm test).
const sum = (a) => a.reduce((x, y) => x + y, 0);

/* ---- Monday morning ---- sample data. Sales = traffic x conversion x UPT x AUR ---- */
export const DRIVERS = ['traffic', 'conversion', 'upt', 'aur'];
export const BEFORE = { people: 4200, sales: 756, units: 1285, takings: 79670 };
const MONDAYS = { conversion: [1.02, 0.83, 0.99, 1.01], aur: [1.02, 1.01, 1.01, 0.8], traffic: [0.84, 1.01, 1, 1.005], upt: [1.01, 1, 0.84, 1] };
export const ORDER = Object.keys(MONDAYS);

export const ratios = (w) => ({ traffic: w.people, conversion: w.sales / w.people, upt: w.units / w.sales, aur: w.takings / w.units });
function week(r) {
  const people = Math.round(r.traffic);
  const sales = Math.round(people * r.conversion);
  const units = Math.round(sales * r.upt);
  return { people, sales, units, takings: Math.round(units * r.aur) };
}
export const monday = (cause) => {
  const b = ratios(BEFORE);
  return week(Object.fromEntries(DRIVERS.map((d, i) => [d, b[d] * MONDAYS[cause][i]])));
};
// What each driver was worth in pounds. Log shares, so the four always add up to the whole change.
export function worth(from, to) {
  const a = ratios(from), b = ratios(to), whole = Math.log(to.takings / from.takings);
  return Object.fromEntries(DRIVERS.map((d) => [d, whole ? (Math.log(b[d] / a[d]) / whole) * (to.takings - from.takings) : 0]));
}
// Fixing the real cause wins back 60% of that driver's drop. Anything else gives its own driver a 2% lift.
export function act(to, cause, action) {
  const a = ratios(BEFORE), b = ratios(to);
  return week({ ...b, [action]: action === cause ? b[action] + (a[action] - b[action]) * 0.6 : b[action] * 1.02 });
}

/* ---- Send the stock ---- sample data ---- */
export const SIZES = ['S', 'M', 'L', 'XL'];
export const DELIVERY = 900;
export const PRICE = 45;
export const STORES = [
  { name: 'City centre', rate: 60, mix: [0.18, 0.34, 0.31, 0.17], trend: 0.97 },
  { name: 'Retail park', rate: 42, mix: [0.12, 0.28, 0.34, 0.26], trend: 1 },
  { name: 'Seaside', rate: 24, mix: [0.24, 0.36, 0.26, 0.14], trend: 1.2 },
  { name: 'Outlet', rate: 34, mix: [0.1, 0.24, 0.34, 0.32], trend: 0.92 },
];
const PACK = [0.2, 0.3, 0.3, 0.2];
const SEASON = [1.1, 1, 1.05, 0.95, 0.9, 0.85];
export const WEEKS = SEASON.length;

// Whole pieces that add up exactly, biggest remainders first.
export function share(total, weights) {
  const w = sum(weights);
  const raw = weights.map((x) => (total * x) / w);
  const out = raw.map(Math.floor);
  const order = raw.map((x, i) => [x - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  const spare = total - sum(out);
  for (let k = 0; k < spare; k++) out[order[k][1]]++;
  return out;
}
export const EVEN = share(DELIVERY, STORES.map(() => 1));
export const BY_RATE = share(DELIVERY / 10, STORES.map((s) => s.rate)).map((x) => x * 10);

// Returns one picture per week: what each store has left, sold and missed, by size.
export function sellThrough(split, ownSizes) {
  const left = STORES.map((s, i) => share(split[i], ownSizes ? s.mix : PACK));
  const sent = left.map((l) => [...l]);
  const missed = STORES.map(() => SIZES.map(() => 0));
  const gone = STORES.map(() => SIZES.map(() => 0)); // the week a size first let a customer down
  const frames = [{ left: left.map((l) => [...l]), missed: missed.map((m) => [...m]), gone: gone.map((g) => [...g]) }];
  SEASON.forEach((f, w) => {
    STORES.forEach((s, i) => {
      const want = share(Math.round(s.rate * s.trend * f), s.mix);
      want.forEach((n, z) => {
        const sold = Math.min(n, left[i][z]);
        left[i][z] -= sold;
        missed[i][z] += n - sold;
        if (n > sold && !gone[i][z]) gone[i][z] = w + 1;
      });
    });
    frames.push({ left: left.map((l) => [...l]), missed: missed.map((m) => [...m]), gone: gone.map((g) => [...g]) });
  });
  const total = (m) => sum(m.map(sum));
  return { frames, sent, left: total(left), missed: total(missed), sold: total(sent) - total(left), gaps: gone.flat().filter(Boolean).length };
}

/* ---- Buy it right ---- real weekly units from last year, at this year's level ---- */
export function buy(units, forecast, uplift, price) {
  const wanted = forecast.map((d) => d * (1 + uplift));
  const want = sum(wanted);
  let stock = units;
  let out = -1;
  const sold = wanted.map((d, i) => {
    const s = Math.min(stock, d);
    stock -= s;
    if (s < d && out < 0) out = i;
    return s;
  });
  const leftAfter = sold.map((_, i) => units - sum(sold.slice(0, i + 1)));
  return { wanted, sold, leftAfter, want, out, cover: units / (want / wanted.length), through: units ? sum(sold) / units : 0, lost: (want - sum(sold)) * price, left: stock * price };
}

/* ---- Build the outfit ---- */
export const upt = (looks) => {
  const bought = looks.filter((l) => l.length);
  return bought.length ? sum(bought.map((l) => l.length)) / bought.length : 0;
};
