// Adapted from Watermelon UI (MIT, https://ui.watermelon.sh, see LICENSE in this folder): pop-stepper and adaptive-slider.
// Changes: both are controlled from outside, wear the open cloth's colours, work from the keyboard and follow
// reduced motion. The slider's filled part is a strip of the cloth itself.
import { motion, MotionConfig } from 'motion/react';
import { cloth } from '../../lib/weaves';

export function PopStepper({ value, onChange, step, min = 0, max, label }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="stepper" role="group" aria-label={label}>
        <motion.button type="button" whileTap={{ scale: 1.12 }} aria-label={`Fewer, ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}>−</motion.button>
        <motion.output key={value} initial={false} animate={{ scale: [1, 1.22, 1], rotate: [0, -5, 0] }} transition={{ duration: 0.3 }}>{value}</motion.output>
        <motion.button type="button" whileTap={{ scale: 1.12 }} aria-label={`More, ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}>+</motion.button>
      </div>
    </MotionConfig>
  );
}

export function AdaptiveSlider({ label, shown, value, min, max, step, onChange, weave }) {
  const at = (value - min) / (max - min);
  const spring = { type: 'spring', stiffness: 420, damping: 36 };
  return (
    <MotionConfig reducedMotion="user">
      <label className="slide">
        <span className="slide-top"><span>{label}</span><b>{shown}</b></span>
        <span className="slide-track">
          <motion.span className="slide-fill" style={cloth(weave)} initial={false} animate={{ width: `calc(${at * 100}% + ${48 - at * 48}px)` }} transition={spring} />
          <motion.span className="slide-thumb" initial={false} animate={{ left: `calc(${at * 100}% + ${-at * 48}px)` }} transition={spring} />
          <input type="range" min={min} max={max} step={step} value={value} aria-valuetext={shown} onChange={(e) => onChange(+e.target.value)} />
        </span>
      </label>
    </MotionConfig>
  );
}
