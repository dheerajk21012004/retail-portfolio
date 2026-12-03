import { useState } from 'react';
import Counter from './vendor/reactbits/Counter';

export const gbp = (v) => `£${Math.round(v).toLocaleString('en-GB')}`;
export const num = (v) => Math.round(v).toLocaleString('en-GB');
export const Sample = () => <p className="sample">Sample data, made up for this page</p>;

// A rolling figure with a plain label
export function Figure({ label, value, decimals = 0, prefix, suffix, tone }) {
  return (
    <div className="figure" data-tone={tone}>
      <h3>{label}</h3>
      <Counter value={+value.toFixed(decimals)} decimals={decimals} prefix={prefix} suffix={suffix} fontSize="var(--fig)" fontWeight={720} locale="en-GB" fade={0.1} intro={false} motionBlur={false} />
    </div>
  );
}

// Remembers a count for "try another"
export const useTurn = () => {
  const [n, set] = useState(0);
  return [n, () => set(n + 1)];
};
