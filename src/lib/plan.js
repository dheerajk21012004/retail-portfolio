// The forecast maths, kept apart from the page so it can be tested (npm test).
const sum = (a) => a.reduce((x, y) => x + y, 0);

// Forecast error: every week's miss added up, as a share of everything that sold.
export const forecastError = (forecast, actual) => sum(actual.map((a, i) => Math.abs(a - forecast[i]))) / sum(actual);

// Last year's shape, at this year's level.
export function buildPlan({ history2010, history2011, cut, weeks, actual, flat }) {
  const thisYear = sum(history2011.slice(0, cut));
  const lastYear = sum(history2010.slice(0, cut));
  const growth = thisYear / lastYear;
  const shape = weeks.map((w) => history2010[w - 1]);
  const plan = shape.map((s) => s * growth);
  const misses = plan.map((p, i) => Math.abs(actual[i] - p));
  return {
    thisYear, lastYear, growth, shape, plan, misses,
    missed: sum(misses),
    sold: sum(actual),
    error: forecastError(plan, actual),
    flatError: forecastError(actual.map(() => flat), actual),
  };
}

// Drawing: put `value` on week `i`, and fill any weeks a fast swipe jumped over.
export function brush(guess, last, i, value) {
  const next = [...guess];
  if (last && Math.abs(i - last.i) > 1) {
    const dir = Math.sign(i - last.i);
    for (let j = last.i + dir; j !== i; j += dir) next[j] = last.value + ((value - last.value) * (j - last.i)) / (i - last.i);
  }
  next[i] = value;
  return next;
}

// Monday of an ISO week, as "8 Nov"
export function weekStart(year, week) {
  const jan4 = Date.UTC(year, 0, 4);
  const day = new Date(jan4).getUTCDay() || 7;
  return new Date(jan4 + ((week - 1) * 7 - (day - 1)) * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}
