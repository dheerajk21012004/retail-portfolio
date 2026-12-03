// The swatch book, in order.
export const SWATCHES = [
  { id: 'monday', cloth: 'houndstooth', name: 'Monday morning', title: 'Monday morning' },
  { id: 'christmas', cloth: 'corduroy', name: 'Draw Christmas', title: 'Draw Christmas' },
  { id: 'stock', cloth: 'seersucker', name: 'Send the stock', title: 'Send the stock' },
  { id: 'buy', cloth: 'herringbone', name: 'Buy it right', title: 'Buy it right' },
  { id: 'weeks', cloth: 'crochet', name: '99 weeks', title: '99 weeks' },
  { id: 'outfit', cloth: 'patchwork', name: 'Build the outfit', title: 'Build the outfit' },
];
export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
