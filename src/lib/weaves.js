// Each cloth is drawn thread by thread into a tile that repeats. The same tile dresses the moving swatches
// (as a WebGL texture) and the still surfaces (as a CSS background). Two tile pixels make one screen pixel.
export const CLOTHS = {
  houndstooth: { deep: '#4d3028', pale: '#d9cde6' },
  corduroy: { deep: '#1f4437', pale: '#b9c08d' },
  seersucker: { deep: '#5f9a95', pale: '#f3ead9' },
  herringbone: { deep: '#a44a2b', pale: '#e9bea0' },
  crochet: { deep: '#742a3c', pale: '#f0e5cf' },
  patchwork: { deep: '#742a3c', pale: '#c9b5dd' },
};

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hash = (a, b) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const T = 4; // tile pixels per thread

// One pixel of a plain loom: which thread is on top here, and how the light sits on it.
function loom(x, y, size, over, warp, weft) {
  const i = Math.floor(x / T);
  const j = Math.floor(y / T);
  const n = size / T;
  const up = over(i, j);
  const across = (up ? x : y) % T;
  const along = (up ? y : x) % T;
  const round = [0.74, 1.03, 1.08, 0.86][across];
  const dip = along === 0 ? 0.93 : 1;
  const yarn = 0.94 + 0.1 * hash(up ? i % n : 99, up ? 7 : j % n) + 0.07 * hash(x, y);
  return [up ? warp(i) : weft(j), round * dip * yarn];
}

const mod = (a, b) => ((a % b) + b) % b;
const twill = (i, j) => mod(i + j, 4) < 2;
const SPEC = {
  houndstooth: ([d, p]) => (x, y, s) => loom(x, y, s, twill, (i) => (i % 8 < 4 ? d : p), (j) => (j % 8 < 4 ? d : p)),
  herringbone: ([d, p]) => (x, y, s) => loom(x, y, s, (i, j) => twill(i % 32 < 16 ? i : -i - 1, j), () => p, () => d),
  seersucker: ([d, p]) => (x, y, s) => {
    const band = Math.floor(x / 16) % 2; // puckered stripe, flat stripe
    const pucker = band ? 0.9 + 0.14 * Math.sin((y / s) * Math.PI * 16 + Math.sin((y / s) * Math.PI * 6 + Math.floor(x / 32)) * 1.5) : 1;
    const [c, l] = loom(x, y, s, (i, j) => (i + j) % 2 === 0, (i) => (Math.floor(i / 4) % 2 ? p : d), () => p);
    return [c, l * pucker];
  },
  corduroy: ([d, p]) => (x, y, s) => {
    const r = ((x % 32) + 0.5) / 32;
    const rib = Math.sin(Math.PI * Math.min(1, r / 0.84));
    if (r > 0.84) return [d, 0.95 + 0.3 * hash(x, y)];
    return [p, 0.66 + 0.4 * Math.pow(rib, 0.6) - 0.12 * (r - 0.42) + 0.13 * (hash(x, Math.floor(y / 3) % (s / 3)) - 0.5) + 0.06 * (hash(x, y) - 0.5)];
  },
  gingham: ([d, p]) => (x, y, s) => loom(x, y, s, (i, j) => (i + j) % 2 === 0, (i) => (i % 32 < 16 ? d : p), (j) => (j % 32 < 16 ? d : p)),
  plain: ([d, p]) => (x, y, s) => loom(x, y, s, (i, j) => (i + j) % 2 === 0, () => p, () => d),
};

function weave(kind, colours, size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const at = SPEC[kind](colours.map(rgb));
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const [col, light] = at(x, y, size);
      const o = (y * size + x) * 4;
      for (let k = 0; k < 3; k++) img.data[o + k] = col[k] * light;
      img.data[o + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  return c;
}

// Hooked, not woven: a net of little arches with holes you can see through, rust chains and a lace zigzag,
// after the shirt in my photo.
function crochet({ deep, pale }, size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  g.fillStyle = deep;
  g.fillRect(0, 0, size, size);
  g.lineCap = g.lineJoin = 'round';
  const yarn = (path, w, col) => {
    for (const [dx, dy, lw, style] of [[1.5, 2, w + 1.5, 'rgb(45 18 22 / .5)'], [0, 0, w, col], [-0.8, -1, w * 0.32, 'rgb(255 255 255 / .42)']]) {
      g.save();
      g.translate(dx, dy);
      g.lineWidth = lw;
      g.strokeStyle = style;
      g.beginPath();
      path();
      g.stroke();
      g.restore();
    }
  };
  const s = 32;
  for (let r = -1; r <= size / 16 + 1; r++)
    for (let q = -1; q <= size / s + 1; q++) {
      const x = q * s + (mod(r, 2) ? s / 2 : 0), y = r * 16;
      yarn(() => { g.moveTo(x, y + 18); g.bezierCurveTo(x + 2, y - 3, x + s - 2, y - 3, x + s, y + 18); }, 8, pale);
    }
  for (let y = -32; y < size + 32; y += 32) {
    yarn(() => { g.moveTo(64, y); g.lineTo(96, y + 16); g.lineTo(64, y + 32); }, 9, pale);
    yarn(() => { g.moveTo(96, y); g.lineTo(64, y + 16); g.lineTo(96, y + 32); }, 5, '#8fae8c');
  }
  for (const x of [32, 128]) for (let y = -16; y < size + 16; y += 16) yarn(() => { g.moveTo(x - 5, y); g.lineTo(x, y + 10); g.lineTo(x + 5, y); }, 6, '#b4573a');
  return c;
}

function patchwork(size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const p = size / 4;
  const bits = [
    ['houndstooth', ['#742a3c', '#ecdcc6']], ['plain', ['#a44a2b', '#c06a44']], ['herringbone', ['#1f4437', '#8fa77b']], ['plain', ['#a994c4', '#cdbbe0']],
    ['seersucker', ['#4d3028', '#d8b79a']], ['plain', ['#5f1f30', '#863549']], ['houndstooth', ['#b4573a', '#f0e5cf']],
  ];
  const order = [0, 1, 2, 3, 4, 5, 6, 2, 3, 6, 0, 1, 5, 2, 4, 0];
  const tiles = bits.map(([k, col]) => weave(k, col, p));
  order.forEach((b, i) => g.drawImage(tiles[b], (i % 4) * p, Math.floor(i / 4) * p));
  g.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    for (const [w, col] of [[4.5, 'rgb(40 20 20 / .45)'], [2.8, '#f3ead9']]) {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      for (let t = 0; t < size; t += 16) {
        g.moveTo(i * p - 5, t + 2); g.lineTo(i * p + 5, t + 8); g.lineTo(i * p - 5, t + 14);
        g.moveTo(t + 2, i * p - 5); g.lineTo(t + 8, i * p + 5); g.lineTo(t + 14, i * p - 5);
      }
      g.stroke();
    }
  }
  return c;
}

// the page itself: quiet, so text reads easily on it
function linen() {
  const c = weave('plain', ['#e1d8e9', '#ebe4f0'], 256);
  const g = c.getContext('2d');
  g.fillStyle = 'rgb(232 225 236 / .6)';
  g.fillRect(0, 0, 256, 256);
  return c;
}

const GROUNDS = { linen, calico: () => weave('plain', ['#e6dbc6', '#f1e9da'], 256), gingham: () => weave('gingham', ['#c98f86', '#f3e9dc'], 256) };
const made = new Map();
export function tile(id) {
  if (!made.has(id)) {
    const col = CLOTHS[id];
    made.set(id, GROUNDS[id] ? GROUNDS[id]() : id === 'crochet' ? crochet(col, 256) : id === 'patchwork' ? patchwork(512) : weave(id, [col.deep, col.pale], 256));
  }
  return made.get(id);
}

// The same tile for CSS: background: var(--cloth) ; background-size: var(--cloth-size)
const urls = new Map();
export function cloth(id) {
  if (!urls.has(id)) urls.set(id, `url(${tile(id).toDataURL()})`);
  return { backgroundImage: urls.get(id), backgroundSize: `${tile(id).width / 2}px` };
}
