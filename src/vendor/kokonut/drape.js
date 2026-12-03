// Moving cloth. Adapted from Kokonut UI "Drape Background" by @dorianbaffier
// (MIT, https://kokonutui.com, https://github.com/kokonut-labs/kokonutui, see LICENSE in this folder).
// Changes: several separate cloths share one canvas, each wears a woven texture, the edges are cut with
// pinking shears, cloths cast a shadow, a finger can move them while the page scrolls, and the hand lifts
// the cloth towards you instead of pressing it away.
const STEP = 1 / 60;
const GRAVITY = 980;
const DAMPING = 0.985;
const ITERATIONS = 4;
const BEND = 0.35;
const FOCAL = 1400;

function makeCloth({ x, y, w, h, gather = 0.95, fold = 5, seed = 0 }) {
  const cols = Math.max(9, Math.min(44, Math.round(w / 17)));
  const restX = w / (cols - 1) / gather;
  const rows = Math.max(9, Math.round(h / restX) + 1);
  const rest = h / (rows - 1);
  const n = cols * rows;
  const pos = new Float32Array(n * 3);
  const uv = new Float32Array(n * 2);
  const pinned = new Uint8Array(n);
  const links = [];
  const lengths = [];
  const stiff = [];
  const link = (a, b, l, s) => { links.push(a, b); lengths.push(l); stiff.push(s); };
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const a = j * cols + i;
      pos.set([x + (i / (cols - 1)) * w, y + j * rest, fold * Math.sin(i * 1.35 + seed) * (0.8 + 0.4 * Math.cos(i * 0.6 + seed))], a * 3);
      uv.set([(i / (cols - 1)) * w, (j / (rows - 1)) * h], a * 2);
      if (j === 0) pinned[a] = 1;
      if (i + 1 < cols && j > 0) link(a, a + 1, restX, 1);
      if (j + 1 < rows) link(a, a + cols, rest, 1);
      if (i + 2 < cols && j > 0) link(a, a + 2, restX * 2, BEND);
      if (j + 2 < rows) link(a, a + cols * 2, rest * 2, BEND);
    }
  const index = new Uint16Array((cols - 1) * (rows - 1) * 6);
  let o = 0;
  for (let j = 0; j < rows - 1; j++)
    for (let i = 0; i < cols - 1; i++) {
      const a = j * cols + i;
      index.set([a, a + 1, a + cols, a + 1, a + cols + 1, a + cols], o);
      o += 6;
    }
  return { x, y, w, h, cols, rows, pos, prev: pos.slice(), pins: pos.slice(0, cols * 3), pinned, uv, index, links: Uint32Array.from(links), lengths: Float32Array.from(lengths), stiff: Float32Array.from(stiff), verts: new Float32Array(n * 6) };
}

function integrate(c, time, wind, hand) {
  const { pos, prev, pinned } = c;
  const reach = hand.on && hand.x > c.x - hand.r && hand.x < c.x + c.w + hand.r;
  let motion = 0;
  for (let n = 0; n < pinned.length; n++) {
    if (pinned[n]) continue;
    const k = n * 3;
    const x = pos[k], y = pos[k + 1], z = pos[k + 2];
    let ax = 0, ay = GRAVITY, az = 0;
    if (wind) {
      const gust = Math.sin(x * 0.006 + time * 0.9) * 0.6 + Math.sin(x * 0.013 - time * 1.7 + y * 0.004) * 0.4;
      az += gust * (0.6 + 0.4 * Math.sin(time * 0.35)) * wind * 260 * ((y - c.y) / 500);
      ax += Math.sin(time * 0.5 + y * 0.003) * wind * 26;
    }
    if (reach) {
      const dx = x - hand.x, dy = y - hand.y, d2 = dx * dx + dy * dy;
      if (d2 < hand.r * hand.r) {
        const f = (1 - Math.sqrt(d2) / hand.r) ** 2;
        az -= f * 7200; // lift it off the page
        ax += f * hand.vx * 150;
        ay += f * hand.vy * 150;
      }
    }
    const vx = (x - prev[k]) * DAMPING, vy = (y - prev[k + 1]) * DAMPING, vz = (z - prev[k + 2]) * DAMPING;
    prev[k] = x; prev[k + 1] = y; prev[k + 2] = z;
    pos[k] = x + vx + ax * STEP * STEP;
    pos[k + 1] = y + vy + ay * STEP * STEP;
    pos[k + 2] = z + vz + az * STEP * STEP;
    motion += Math.abs(vx) + Math.abs(vy) + Math.abs(vz);
  }
  return motion / pinned.length;
}

function relax(c) {
  const { pos, pinned, links, lengths, stiff } = c;
  for (let it = 0; it < ITERATIONS; it++) {
    for (let l = 0; l < lengths.length; l++) {
      const a = links[l * 2], b = links[l * 2 + 1], ka = a * 3, kb = b * 3;
      const dx = pos[kb] - pos[ka], dy = pos[kb + 1] - pos[ka + 1], dz = pos[kb + 2] - pos[ka + 2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      const diff = (d - lengths[l]) / d;
      if (stiff[l] < 1 && diff > 0) continue; // bend links only resist being squeezed
      const wa = 1 - pinned[a], wb = 1 - pinned[b], s = (diff * stiff[l]) / (wa + wb || 1);
      pos[ka] += dx * s * wa; pos[ka + 1] += dy * s * wa; pos[ka + 2] += dz * s * wa;
      pos[kb] -= dx * s * wb; pos[kb + 1] -= dy * s * wb; pos[kb + 2] -= dz * s * wb;
    }
    pos.set(c.pins, 0);
  }
}

function writeVerts({ cols, rows, pos, verts }) {
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const n = j * cols + i;
      const l = (j * cols + Math.max(i - 1, 0)) * 3, r = (j * cols + Math.min(i + 1, cols - 1)) * 3;
      const u = (Math.max(j - 1, 0) * cols + i) * 3, d = (Math.min(j + 1, rows - 1) * cols + i) * 3;
      const ax = pos[r] - pos[l], ay = pos[r + 1] - pos[l + 1], az = pos[r + 2] - pos[l + 2];
      const bx = pos[d] - pos[u], by = pos[d + 1] - pos[u + 1], bz = pos[d + 2] - pos[u + 2];
      let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax;
      const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      verts.set([pos[n * 3], pos[n * 3 + 1], pos[n * 3 + 2], nx / len, ny / len, nz / len], n * 6);
    }
}

const VERTEX = `
attribute vec3 aPos; attribute vec3 aNormal; attribute vec2 aUv;
uniform vec2 uSize; uniform vec2 uOff;
varying vec3 vNormal; varying vec2 vUv;
void main() {
  float s = ${FOCAL.toFixed(1)} / (${FOCAL.toFixed(1)} + aPos.z);
  vec2 p = uSize * 0.5 + (aPos.xy - uSize * 0.5) * s + uOff * (1.0 + max(-aPos.z, 0.0) / 60.0);
  gl_Position = vec4(p.x / uSize.x * 2.0 - 1.0, 1.0 - p.y / uSize.y * 2.0, clamp(aPos.z / 4000.0, -1.0, 1.0), 1.0);
  vNormal = aNormal; vUv = aUv;
}`;
const FRAGMENT = `
precision mediump float;
uniform sampler2D uTex; uniform vec2 uCloth; uniform float uTile; uniform float uShadow; uniform float uPink;
varying vec3 vNormal; varying vec2 vUv;
float tooth(float v) { return abs(fract(v / 11.0) - 0.5) * 11.0; }
void main() {
  float edge = min(min(vUv.x - tooth(vUv.y), uCloth.x - vUv.x - tooth(vUv.y)), uCloth.y - vUv.y - tooth(vUv.x));
  float a = mix(1.0, smoothstep(0.0, 0.9, edge), uPink);
  if (a < 0.02) discard;
  if (uShadow > 0.0) { gl_FragColor = vec4(0.22, 0.11, 0.16, 1.0) * uShadow * a; return; }
  vec3 n = normalize(vNormal);
  if (n.z > 0.0) n = -n;
  vec3 light = normalize(vec3(-0.5, -0.45, -0.72));
  float d = max(dot(n, light), 0.0);
  float sheen = pow(max(dot(reflect(-light, n), vec3(0.0, 0.0, -1.0)), 0.0), 14.0);
  vec3 col = texture2D(uTex, vUv / uTile).rgb * (0.45 + 0.7 * d) + sheen * 0.04;
  gl_FragColor = vec4(col * a, a);
}`;

// cloths: () => [{ x, y, w, h, tex: canvas, ... }] measured in canvas pixels. Returns controls, or null without WebGL.
export function hang(canvas, area, cloths, { wind = 1, still = false, pink = 1, reach = 105, onFrame } = {}) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return null;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(prog, s);
  }
  ['aPos', 'aNormal', 'aUv'].forEach((n, i) => gl.bindAttribLocation(prog, i, n));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const u = Object.fromEntries(['uSize', 'uOff', 'uCloth', 'uTile', 'uShadow', 'uPink'].map((n) => [n, gl.getUniformLocation(prog, n)]));
  [0, 1, 2].forEach((i) => gl.enableVertexAttribArray(i));
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.depthFunc(gl.LEQUAL);
  gl.uniform1f(u.uPink, pink);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const textures = new Map();
  const texture = (src) => {
    if (!textures.has(src)) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      textures.set(src, t);
    }
    return textures.get(src);
  };

  const hand = { x: 0, y: 0, vx: 0, vy: 0, on: false, r: reach };
  let list = [];
  let W = 0, H = 0, raf = 0, last = 0, carry = 0, time = 0, quiet = 0;
  let seen = true, paused = false;

  const draw = () => {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const c of list) {
      writeVerts(c, c.verts);
      gl.bindBuffer(gl.ARRAY_BUFFER, c.vbo);
      gl.bufferData(gl.ARRAY_BUFFER, c.verts, gl.DYNAMIC_DRAW);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      gl.bindBuffer(gl.ARRAY_BUFFER, c.uvo);
      gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, c.ibo);
      gl.bindTexture(gl.TEXTURE_2D, texture(c.tex));
      gl.uniform2f(u.uCloth, c.w, c.h);
      gl.uniform1f(u.uTile, c.tex.width / 2);
      gl.disable(gl.DEPTH_TEST);
      for (const [x, y, a] of pink ? [[3, 5, 0.1], [6, 10, 0.07], [10, 17, 0.05]] : []) {
        gl.uniform2f(u.uOff, x, y);
        gl.uniform1f(u.uShadow, a);
        gl.drawElements(gl.TRIANGLES, c.index.length, gl.UNSIGNED_SHORT, 0);
      }
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.uniform2f(u.uOff, 0, 0);
      gl.uniform1f(u.uShadow, 0);
      gl.drawElements(gl.TRIANGLES, c.index.length, gl.UNSIGNED_SHORT, 0);
    }
    onFrame?.(list);
  };
  const step = () => {
    time += STEP;
    let m = 0;
    for (const c of list) {
      m = Math.max(m, integrate(c, time, still ? 0 : wind, hand));
      relax(c);
    }
    return m;
  };
  const drop = () => list.forEach((c) => [c.vbo, c.uvo, c.ibo].forEach((b) => gl.deleteBuffer(b)));
  const build = () => {
    const r = canvas.getBoundingClientRect();
    if (r.width < 2) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.uSize, W, H);
    drop();
    list = cloths().map((spec, i) => {
      const c = Object.assign(makeCloth({ seed: i * 1.7, ...spec }), { tex: spec.tex, vbo: gl.createBuffer(), uvo: gl.createBuffer(), ibo: gl.createBuffer() });
      gl.bindBuffer(gl.ARRAY_BUFFER, c.uvo);
      gl.bufferData(gl.ARRAY_BUFFER, c.uv, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, c.ibo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, c.index, gl.STATIC_DRAW);
      return c;
    });
    for (let i = 0; i < 150; i++) step(); // let it settle, so it opens already hanging
    draw();
  };
  const frame = (now) => {
    raf = 0;
    carry += last ? Math.min((now - last) / 1000, 0.1) : STEP;
    last = now;
    let moved = 0;
    for (let s = 0; carry >= STEP && s < 3; s++, carry -= STEP) moved = step();
    carry = Math.min(carry, STEP);
    hand.vx *= 0.8;
    hand.vy *= 0.8;
    draw();
    quiet = moved < 0.02 ? quiet + 1 : 0;
    if (wind || hand.on || quiet < 30) start();
  };
  const start = () => {
    if (raf || still || paused || !seen || document.hidden) return;
    raf = requestAnimationFrame(frame);
  };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; last = 0; };

  const touch = (x, y) => {
    const r = canvas.getBoundingClientRect();
    x -= r.left; y -= r.top;
    if (hand.on) {
      const lim = (v) => Math.max(-18, Math.min(18, v));
      hand.vx = hand.vx * 0.5 + lim(x - hand.x) * 0.5;
      hand.vy = hand.vy * 0.5 + lim(y - hand.y) * 0.5;
    }
    Object.assign(hand, { x, y, on: true });
    start();
  };
  const away = new AbortController();
  const on = (t, n, f) => t.addEventListener(n, f, { passive: true, signal: away.signal });
  if (!still) {
    on(area, 'pointermove', (e) => e.pointerType === 'mouse' && touch(e.clientX, e.clientY));
    on(area, 'pointerleave', () => (hand.on = false));
    on(area, 'touchstart', (e) => { hand.on = false; touch(e.touches[0].clientX, e.touches[0].clientY); });
    on(area, 'touchmove', (e) => touch(e.touches[0].clientX, e.touches[0].clientY));
    on(area, 'touchend', () => (hand.on = false));
    on(area, 'touchcancel', () => (hand.on = false));
  }
  on(document, 'visibilitychange', () => (document.hidden ? stop() : start()));
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; seen ? start() : stop(); });
  io.observe(canvas);
  let first = true;
  const ro = new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect();
    if (!first && Math.abs(r.width - W) < 1 && Math.abs(r.height - H) < 1) return;
    first = false;
    build();
    start();
  });
  ro.observe(canvas);

  return {
    remeasure() { build(); start(); },
    // let go of the cloth and lay it straight, so it is never left mid swing behind an open one
    pause(v) { paused = v; hand.on = false; hand.vx = hand.vy = 0; v ? stop() : (build(), start()); },
    // bring the cloth under this point to life, for keyboard focus
    nudge(i) {
      const c = list[i];
      if (!c || still) return;
      Object.assign(hand, { x: c.x + c.w / 2, y: c.y + c.h * 0.6, vx: 8, vy: 0, on: true });
      start();
      setTimeout(() => (hand.on = false), 350);
    },
    destroy() { stop(); away.abort(); io.disconnect(); ro.disconnect(); drop(); textures.forEach((t) => gl.deleteTexture(t)); gl.deleteProgram(prog); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
