// Pure generator: every building is a list of primitives [kind, x, y, z, sx, sy, sz, yaw, material, rgb].
// kind 0 = box, 1 = cylinder (sy = height, sx = sz = diameter). The base sits at y = 0, centred on x/z = 0.
const BuildGen = (() => {
  const MATS = ['Concrete','Glass','Metal','Brick','SmoothPlastic','Neon','Slate'];
  const rgb = (r, g, b) => (r << 16) | (g << 8) | b;
  const r2 = v => Math.round(v * 100) / 100;
  const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const PALS = {
    glass:    {win:'curtain', wall:[2,rgb(45,78,104)],  glass:rgb(60,110,150),  trim:[2,rgb(190,198,208)], base:[0,rgb(120,126,132)], accent:rgb(110,220,255)},
    concrete: {win:'ribbon',  wall:[0,rgb(176,172,164)], glass:rgb(70,100,120),  trim:[0,rgb(125,122,116)], base:[0,rgb(140,137,130)], accent:rgb(255,200,90)},
    brick:    {win:'ribbon',  wall:[3,rgb(150,82,62)],   glass:rgb(40,56,70),    trim:[0,rgb(220,210,190)], base:[3,rgb(110,62,48)],   accent:rgb(255,170,60)},
    dark:     {win:'ribbon',  wall:[6,rgb(52,56,64)],    glass:rgb(255,196,110), trim:[2,rgb(24,26,30)],    base:[6,rgb(36,38,44)],    accent:rgb(255,60,120)},
    sand:     {win:'ribbon',  wall:[0,rgb(205,184,142)], glass:rgb(60,86,96),    trim:[0,rgb(240,236,226)], base:[0,rgb(170,150,112)], accent:rgb(60,220,200)}
  };
  const P = (k, x, y, z, sx, sy, sz, ry, m) => [k, r2(x), r2(y), r2(z), r2(sx), r2(sy), r2(sz), r2(ry), m[0], m[1], m[2] || 0];
  const box = (x, y, z, sx, sy, sz, m, ry = 0) => P(0, x, y, z, sx, sy, sz, ry, m);
  const cyl = (x, y, z, dia, h, m) => P(1, x, y, z, dia, h, dia, 0, m);
  const solid = (round, x, y, z, w, d, h, m) => round ? cyl(x, y, z, w, h, m) : box(x, y, z, w, h, d, m);

  // One tower section: core, window bands or glass fins, corner columns, roof slab. Returns the y of its top.
  const shaft = (o, pal, win, out) => {
    const {x, z, w, d, y0, h, round, maxF} = o;
    const floors = Math.max(3, Math.min(maxF, Math.round(h / 6))), fh = h / floors;
    const glass = [1, pal.glass, 1];
    out.push(solid(round, x, y0 + h / 2, z, w, d, h, pal.wall));
    if (win === 'ribbon') {
      for (let i = 0; i < floors; i++) {
        const lobby = i === 0, rh = lobby ? fh * 0.8 : fh * 0.5;
        out.push(solid(round, x, y0 + fh * i + (lobby ? fh * 0.4 + 0.2 : fh * 0.5), z, w + 0.5, d + 0.5, rh, glass));
      }
    } else {
      for (let i = 0; i < floors; i++) out.push(solid(round, x, y0 + fh * (i + 0.5), z, w + 0.4, d + 0.4, fh * 0.72, glass));
      for (let i = 4; i < floors; i += 4) out.push(solid(round, x, y0 + fh * i, z, w + 1, d + 1, 0.9, pal.trim));
    }
    if (round) {
      const n = Math.max(8, Math.min(18, Math.round(Math.PI * w / 5)));
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; out.push(box(x + Math.cos(a) * w / 2, y0 + h / 2, z + Math.sin(a) * w / 2, 0.9, h, 0.9, pal.trim, Math.PI / 2 - a)); }
    } else {
      for (const [sx, sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]) out.push(box(x + sx * w / 2, y0 + h / 2, z + sz * d / 2, 1.6, h, 1.6, pal.trim));
      if (win === 'curtain') {
        const nx = Math.min(5, Math.floor(w / 9)), nz = Math.min(5, Math.floor(d / 9));
        for (let i = 1; i <= nx; i++) { const u = -w / 2 + w * i / (nx + 1); out.push(box(x + u, y0 + h / 2, z + d / 2, 0.6, h, 0.8, pal.trim), box(x + u, y0 + h / 2, z - d / 2, 0.6, h, 0.8, pal.trim)); }
        for (let i = 1; i <= nz; i++) { const v = -d / 2 + d * i / (nz + 1); out.push(box(x + w / 2, y0 + h / 2, z + v, 0.8, h, 0.6, pal.trim), box(x - w / 2, y0 + h / 2, z + v, 0.8, h, 0.6, pal.trim)); }
      }
    }
    out.push(solid(round, x, y0 + h + 0.6, z, w + 1.2, d + 1.2, 1.2, pal.trim));
    return y0 + h + 1.2;
  };

  const podium = (x, z, w, d, h, round, pal, out) => {
    out.push(solid(round, x, h / 2, z, w, d, h, pal.base));
    out.push(solid(round, x, h * 0.45, z, w + 0.5, d + 0.5, h * 0.4, [1, pal.glass, 1]));
    out.push(solid(round, x, h + 0.6, z, w + 1.2, d + 1.2, 1.2, pal.trim));
    return h + 1.2;
  };

  const crown = (kind, x, y, z, w, d, round, pal, out) => {
    const s = round ? w : Math.min(w, d), anten = [2, pal.accent];
    if (kind === 'dome' && !round) kind = 'spire';
    if (kind === 'flat') {
      out.push(solid(round, x, y + 2.5, z, w * 0.45, d * 0.45, 5, pal.trim));
      out.push(cyl(x + w * 0.22, y + 1.8, z - d * 0.18, Math.max(2, w * 0.16), 3.6, pal.base));
    } else if (kind === 'spire') {
      out.push(solid(round, x, y + 4, z, s * 0.6, s * 0.6, 8, pal.trim));
      out.push(solid(round, x, y + 15, z, s * 0.3, s * 0.3, 14, pal.trim));
      out.push(cyl(x, y + 37, z, 1.2, 30, anten));
    } else if (kind === 'dome') {
      let cy = y;
      [[0.92, 2.2], [0.72, 2.4], [0.48, 2.6], [0.2, 3]].forEach(([f, h], i) => { out.push(cyl(x, cy + h / 2, z, w * f, h, i < 3 ? [1, pal.glass, 1] : pal.trim)); cy += h; });
      out.push(cyl(x, cy + 5, z, 1, 10, anten));
    } else {
      if (round) out.push(cyl(x, y + 0.5, z, w + 1.4, 1, [5, pal.accent]), cyl(x, y + 6, z, w * 0.5, 10, [1, pal.glass, 1]));
      else {
        for (const [sx, sz] of [[1,1],[1,-1],[-1,1],[-1,-1]]) out.push(box(x + sx * w / 2, y + 5, z + sz * d / 2, 1.2, 10, 1.2, [5, pal.accent]));
        out.push(box(x, y + 10.4, z, w + 1.4, 0.8, d + 1.4, [5, pal.accent]));
      }
    }
  };

  const NAMES = {block:'Block', cylinder:'Cylinder', stepped:'Stepped', roundStepped:'RoundStepped', podium:'Podium', twin:'Twin', warehouse:'Warehouse', mall:'Mall', lowrise:'Lowrise', slab:'Slab', factory:'Factory', courtyard:'Courtyard', campus:'Campus', depot:'Depot', terraced:'Terraced'};
  const SHAPES = ['block','block','cylinder','cylinder','stepped','roundStepped','podium','twin','warehouse','mall','lowrise','lowrise','slab','slab','factory','courtyard','campus','depot','terraced'];

  const make = (shape, o, rng) => {
    const pick = a => a[Math.floor(rng() * a.length)];
    const pal = PALS[o.style === 'mixed' ? pick(Object.keys(PALS)) : o.style];
    const win = o.win === 'auto' ? pal.win : o.win;
    const H = o.minH + rng() * (o.maxH - o.minH), W = o.minW + rng() * (o.maxW - o.minW);
    const kind = o.crown === 'auto' ? pick(['flat', 'spire', 'crown', 'dome']) : o.crown;
    const out = [];
    const D = W * (0.75 + rng() * 0.5);
    const lowest = Math.max(60, H);
    const flat = (a, b) => a + rng() * (b - a);
    if (shape === 'warehouse') {
      const w = W * 1.8, d = W * 1.2, h = flat(14, 22);
      out.push(box(0, h / 2, 0, w, h, d, pal.wall), box(0, h + 0.5, 0, w + 1, 1, d + 1, pal.trim));
      const n = 3 + Math.floor(rng() * 3);
      for (let i = 0; i < n; i++) out.push(box(-w / 2 + w * (i + 0.5) / n, h + 2.5, 0, w / n * 0.6, 3, d * 0.9, pal.base), box(-w / 2 + w * (i + 0.5) / n, h + 4.4, 0, w / n * 0.3, 0.8, d * 0.8, [1, pal.glass, 1]));
      for (const side of [1, -1]) for (let i = 0; i < 5; i++) out.push(box(-w / 2 + w * (i + 0.5) / 5, h * 0.72, side * d / 2, w / 8, h * 0.2, 0.6, [1, pal.glass, 1]));
      for (const x of [-w * 0.25, w * 0.25]) out.push(box(x, 5, d / 2, 9, 10, 0.8, pal.trim));
    } else if (shape === 'mall') {
      const w = W * 2, d = W * 1.4, floors = 2 + Math.floor(rng() * 2), h = floors * 11;
      out.push(box(0, h / 2, 0, w, h, d, pal.wall), box(0, h + 0.6, 0, w + 1.4, 1.2, d + 1.4, pal.trim));
      for (let i = 0; i < floors; i++) out.push(box(0, i * 11 + 5.5, 0, w + 0.5, 5, d + 0.5, [1, pal.glass, 1]));
      out.push(box(0, 10, d / 2 + 3, w * 0.35, 1, 6, pal.trim), box(0, h + 2.4, 0, w * 0.3, 2.4, d * 0.3, [1, pal.glass, 1]));
      for (const x of [-w * 0.32, w * 0.32]) out.push(box(x, h + 3.2, -d * 0.2, w * 0.14, 4, d * 0.2, pal.base));
    } else if (shape === 'lowrise') {
      const h = flat(24, 46);
      shaft({x: 0, z: -W * 0.4, w: W * 1.5, d: W * 0.55, y0: 0, h, round: false, maxF: 8}, pal, 'ribbon', out);
      shaft({x: -W * 0.475, z: W * 0.275, w: W * 0.55, d: W * 0.8, y0: 0, h, round: false, maxF: 8}, pal, 'ribbon', out);
    } else if (shape === 'slab') {
      const w = W * 1.9, d = W * 0.7, top = shaft({x: 0, z: 0, w, d, y0: 0, h: flat(30, 58), round: false, maxF: 10}, pal, win, out);
      crown('flat', 0, top, 0, w, d, false, pal, out);
    } else if (shape === 'block' || shape === 'cylinder') {
      const round = shape === 'cylinder', d = round ? W : D;
      let y0 = 0;
      if (rng() < 0.65) y0 = podium(0, 0, W + 14 + rng() * 12, d + 14 + rng() * 12, 10 + rng() * 8, round, pal, out);
      const top = shaft({x: 0, z: 0, w: W, d, y0, h: lowest - y0, round, maxF: 26}, pal, win, out);
      crown(kind, 0, top, 0, W, d, round, pal, out);
    } else if (shape === 'stepped' || shape === 'roundStepped') {
      const round = shape === 'roundStepped', n = 3 + Math.floor(rng() * 2);
      const share = [0.42, 0.28, 0.2, 0.1].slice(0, n), sum = share.reduce((a, b) => a + b, 0);
      const f = [1, 0.78, 0.6, 0.44];
      let y = 0, x = 0, z = 0, last = [W, round ? W : D];
      for (let i = 0; i < n; i++) {
        const w = W * f[i], d = round ? w : D * f[i];
        if (i) { x += (rng() - 0.5) * (last[0] - w) * 0.6; z += (rng() - 0.5) * (last[1] - d) * 0.6; }
        y = shaft({x, z, w, d, y0: y, h: lowest * share[i] / sum, round, maxF: 11}, pal, win, out);
        last = [w, d];
      }
      crown(kind, x, y, z, last[0], last[1], round, pal, out);
    } else if (shape === 'podium') {
      const round = rng() < 0.5, d = round ? W : W * 0.9;
      const y0 = podium(0, 0, W * 2, W * 1.6, 16 + rng() * 8, false, pal, out);
      const top = shaft({x: W * 0.15, z: 0, w: W, d, y0, h: lowest - y0, round, maxF: 24}, pal, win, out);
      crown(kind, W * 0.15, top, 0, W, d, round, pal, out);
    } else if (shape === 'factory') {
      const w = W * 2.2, d = W * 1.5, h = flat(12, 18), n = 4 + Math.floor(rng() * 3), tw = w / n;
      out.push(box(0, h / 2, 0, w, h, d, pal.wall), box(0, h + 0.4, 0, w + 1, 0.8, d + 1, pal.trim));
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + tw * (i + 0.5);
        out.push(box(x, h + 2.8, 0, tw * 0.9, 4, d * 0.96, pal.base), box(x - tw * 0.2, h + 5.2, 0, tw * 0.45, 2.4, d * 0.9, [1, pal.glass, 1]));
      }
      for (const side of [1, -1]) out.push(box(0, h * 0.58, side * d / 2, w * 0.9, h * 0.24, 0.6, [1, pal.glass, 1]));
      for (const x of [-w * 0.38, w * 0.4]) out.push(cyl(x, h + 12, -d * 0.3, 4, 24, pal.trim));
      out.push(box(w * 0.3, 5, d / 2 + 2, w * 0.25, 10, 4, pal.base));
    } else if (shape === 'courtyard') {
      const w = W * 2, d = W * 1.7, t = W * 0.5, h = flat(22, 38);
      shaft({x: 0, z: -d / 2 + t / 2, w, d: t, y0: 0, h, round: false, maxF: 7}, pal, 'ribbon', out);
      for (const s of [1, -1]) shaft({x: s * (w / 2 - t / 2), z: t / 2, w: t, d: d - t, y0: 0, h: h * 0.85, round: false, maxF: 7}, pal, 'ribbon', out);
      out.push(box(0, 4, d / 2 - 1, w * 0.3, 0.8, 5, pal.trim), box(0, 0.3, t / 2, w - t * 2, 0.6, d - t, pal.base));
    } else if (shape === 'campus') {
      const bw = W * 0.8, bd = W * 0.7, gap = W * 0.3, hs = [flat(14, 30), flat(14, 30), flat(14, 30), flat(14, 30)];
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        const x = (i - 0.5) * (bw + gap), z = (j - 0.5) * (bd + gap);
        const top = shaft({x, z, w: bw, d: bd, y0: 0, h: hs[i * 2 + j], round: false, maxF: 6}, pal, 'ribbon', out);
        if (i === j) crown('flat', x, top, z, bw, bd, false, pal, out);
      }
      for (const j of [0, 1]) { const z = (j - 0.5) * (bd + gap); out.push(box(0, 8, z, gap + 2, 4, 5, pal.trim), box(0, 8, z, gap + 2.2, 2.6, 5.2, [1, pal.glass, 1])); }
      for (const i of [0, 1]) { const x = (i - 0.5) * (bw + gap); out.push(box(x, 8, 0, 5, 4, gap + 2, pal.trim), box(x, 8, 0, 5.2, 2.6, gap + 2.2, [1, pal.glass, 1])); }
    } else if (shape === 'depot') {
      const w = W * 2.2, sd = W * 0.45, n = 3, h = flat(8, 12);
      for (let i = 0; i < n; i++) {
        const z = (i - (n - 1) / 2) * (sd + 5);
        out.push(box(0, h / 2, z, w, h, sd, pal.wall), box(0, h + 0.5, z, w + 1, 1, sd + 1, pal.trim));
        for (let k = 0; k < 5; k++) out.push(box(-w / 2 + w * (k + 0.5) / 5, h * 0.4, z + sd / 2, w / 8, h * 0.6, 0.6, [1, pal.glass, 1]));
      }
      out.push(box(0, 0.3, 0, w + 4, 0.6, (n - 1) * (sd + 5) + sd + 4, pal.base));
    } else if (shape === 'terraced') {
      const w = W * 2.4, d = W * 1.6, f = [1, 0.78, 0.56];
      let y = 0;
      for (let i = 0; i < 3; i++) y = shaft({x: 0, z: 0, w: w * f[i], d: d * f[i], y0: y, h: flat(9, 14), round: false, maxF: 3}, pal, i === 0 ? 'curtain' : 'ribbon', out);
      crown('flat', 0, y, 0, w * f[2], d * f[2], false, pal, out);
    } else {
      const w = W * 0.8, round = rng() < 0.4, gap = W * 0.62;
      const y0 = podium(0, 0, W * 2.9, W * 1.2, 7, false, pal, out);
      const h2 = lowest * (0.85 + rng() * 0.1);
      const t1 = shaft({x: -gap, z: 0, w, d: w, y0, h: lowest - y0, round, maxF: 16}, pal, win, out);
      const t2 = shaft({x: gap, z: 0, w, d: w, y0, h: h2 - y0, round, maxF: 16}, pal, win, out);
      crown(kind, -gap, t1, 0, w, w, round, pal, out);
      crown(kind, gap, t2, 0, w, w, round, pal, out);
      const yb = y0 + (h2 - y0) * 0.68, len = gap * 2 - w + 2;
      out.push(box(0, yb, 0, len, 6, W * 0.35, pal.trim), box(0, yb, 0, len, 3.6, W * 0.35 + 0.5, [1, pal.glass, 1]));
    }
    let hx = 0, hz = 0, hy = 0;
    for (const p of out) { hx = Math.max(hx, Math.abs(p[1]) + p[4] / 2); hz = Math.max(hz, Math.abs(p[3]) + p[6] / 2); hy = Math.max(hy, p[2] + p[5] / 2); }
    return {name: NAMES[shape], shape, w: r2(hx * 2), d: r2(hz * 2), h: r2(hy), p: out};
  };

  const generate = o => {
    const list = [];
    for (let i = 0; i < o.count; i++) {
      const rng = mulberry(o.seed * 1009 + i * 7919 + 13);
      const shape = o.shape === 'auto' ? SHAPES[Math.floor(rng() * SHAPES.length)] : o.shape;
      list.push(make(shape, o, rng));
    }
    return list;
  };
  // Window flag; designs saved before it existed count their glass as windows.
  const isWindow = p => (p[10] === undefined ? p[8] === 1 : p[10] === 1);
  const DEFAULTS = {shape:'auto', count:24, seed:1, style:'mixed', crown:'auto', win:'auto', minH:90, maxH:240, minW:32, maxW:60};

  // One design per lot [x, y, z, width, depth, angle]: the best fitting of a few random picks, turned if that fits better.
  // Returns [design, x, y, z, yaw, horizontal scale, height scale].
  const place = (lots, designs, seed) => {
    if (!designs.length) return [];
    const rng = mulberry((seed | 0) * 31 + 5);
    return lots.map(([x, y, z, w, d, a]) => {
      let best = null;
      for (let t = 0; t < 6; t++) {
        const i = Math.floor(rng() * designs.length), b = designs[i];
        for (const turn of [0, 1]) {
          const s = Math.min((w - 1) / (turn ? b.d : b.w), (d - 1) / (turn ? b.w : b.d), 1);
          if (!best || s > best.s) best = {i, s, turn};
        }
        if (best.s >= 0.8) break; // good enough: keeps narrow towers from winning every lot
      }
      const sy = Math.min(1, Math.max(best.s, 0.45 + rng() * 0.2));
      const r3 = v => Math.round(v * 1000) / 1000;
      return [best.i, x, y, z, r3(a + best.turn * Math.PI / 2), r3(best.s), r3(sy)];
    });
  };

  // Preview stand-in: only the chunky walls, no windows, fins or roof details.
  const lowDetail = b => {
    const big = b.p.filter(p => !isWindow(p) && p[4] >= b.w * 0.2 && p[6] >= b.d * 0.2 && p[5] >= 4);
    return big.length ? big : b.p.slice(0, 1);
  };


  // Seven damage states (1 light .. 7 collapsed), derived from an intact design: the top is sheared off, steel beams and rebar poke out,
  // floor slabs hang from the break and rubble spills around the base. Rows are the usual primitive plus pitch and roll (indices 11, 12).
  const DAMAGE_NAMES = ['Light', 'Moderate', 'Heavy', 'Ruined', 'Wrecked', 'Gutted', 'Collapsed'];
  const hashOf = b => { let h = 2166136261; for (const c of (b.name || '') + '|' + b.w + '|' + b.d + '|' + b.h + '|' + b.p.length) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
  const shade = (c, f) => rgb(Math.min(255, (c >> 16 & 255) * f | 0), Math.min(255, (c >> 8 & 255) * f | 0), Math.min(255, (c & 255) * f | 0));
  const damage = (b, level) => {
    const L = Math.max(1, Math.min(7, level | 0)), M = Math.min(L, 4), flat = L === 7, rng = mulberry(hashOf(b) + L * 7907);
    const yCut = b.h * (1 - [0.05, 0.13, 0.25, 0.4, 0.57, 0.76, 0.96][L - 1]);
    const out = [], row = (k, x, y, z, sx, sy, sz, ry, m, c, win, pt, rl) => [k, r2(x), r2(y), r2(z), r2(sx), r2(sy), r2(sz), r2(ry), m, c, win, r2(pt), r2(rl)];
    let ex = 0, ez = 0, big = null, bigV = 0;
    for (const p of b.p) {
      let [k, x, y, z, sx, sy, sz, ry, m, c] = p;
      const win = isWindow(p) ? 1 : 0, bot = y - sy / 2;
      if (bot >= yCut - 0.01 || (flat && (win || m === 5))) continue;
      if (win && rng() < 0.1 * L) continue; // blown-out windows
      let cut = yCut;
      if (Math.min(sx, sz) < 3 && sy > 6) cut += flat ? rng() * b.h * 0.02 : rng() * b.h * 0.05 * M; // slender columns break at ragged heights
      if (y + sy / 2 > cut) {
        sy = cut - bot; y = bot + sy / 2;
        if (sx > 3 && sz > 3) { ex = Math.max(ex, Math.abs(x) + sx / 2); ez = Math.max(ez, Math.abs(z) + sz / 2); }
      }
      if (!win && sx * sy * sz > bigV) { bigV = sx * sy * sz; big = [m, c]; }
      out.push(row(k, x, y, z, sx, sy, sz, ry, m, c, win, 0, 0));
    }
    ex = ex || b.w / 2; ez = ez || b.d / 2;
    const wall = big || [0, rgb(150, 148, 142)], steel = [[2, rgb(96, 100, 108)], [2, rgb(112, 70, 50)], [2, rgb(70, 72, 78)]];
    const at = (e, s) => (rng() * 2 - 1) * e * s;
    for (let i = 0; i < 3 + 3 * M; i++) { // steel beams (web + flange) leaning out of the break
      const len = 5 + rng() * (7 + 5 * M), pt = flat ? 1.3 + rng() * 0.25 : (rng() - 0.5) * 0.5, rl = (rng() - 0.5) * 0.5, s = steel[Math.floor(rng() * 3)], th = 1.4 + rng() * 1.2;
      const y = flat ? b.h * 0.03 + rng() * b.h * 0.06 : yCut - 3 + len * Math.cos(Math.max(Math.abs(pt), Math.abs(rl))) / 2, x = at(ex, 0.85), z = at(ez, 0.85), yw = rng() * Math.PI;
      out.push(row(0, x, y, z, 0.45, len, th, yw, s[0], s[1], 0, pt, rl), row(0, x, y, z, th, len, 0.45, yw, s[0], s[1], 0, pt, rl));
    }
    for (let i = 0; i < 4 * M; i++) { // rebar
      const len = 3 + rng() * 6;
      out.push(row(1, at(ex, 0.9), yCut - 1 + len / 2, at(ez, 0.9), 0.3, len, 0.3, 0, 2, rgb(84, 62, 50), 0, (rng() - 0.5) * 0.5, (rng() - 0.5) * 0.5));
    }
    for (let i = 0; i < (flat ? 0 : M - 1); i++) { // floor slabs hanging off the break
      const side = rng() < 0.5 ? -1 : 1;
      out.push(row(0, side * ex * 0.55, Math.max(1, yCut - 2 - rng() * 8), at(ez, 0.4), ex * (0.5 + rng() * 0.5), 0.9, ez * (0.4 + rng() * 0.5), 0, 0, shade(wall[1], 0.8), 0, (rng() - 0.5) * 0.15, side * (0.25 + rng() * 0.35)));
    }
    const dir = rng() * Math.PI * 2; // rubble piles up on the side the building fell towards
    const rubble = (s, e) => {
      const a = dir + (rng() + rng() - 1) * 1.5, ca = Math.cos(a), sa = Math.sin(a), edge = 1 / Math.max(Math.abs(ca) / (b.w / 2), Math.abs(sa) / (b.d / 2), 1e-6);
      const sy = s * (0.35 + rng() * 0.6), sz = s * (0.6 + rng() * 0.7);
      out.push(row(0, ca * (edge + e), Math.max(s, sy, sz) * 0.3, sa * (edge + e), s, sy, sz, rng() * Math.PI, wall[0], shade(wall[1], 0.75 + rng() * 0.4), 0, (rng() - 0.5) * 0.9, (rng() - 0.5) * 0.9));
    };
    for (let i = 0; i < 6 + 9 * L; i++) rubble(0.8 + rng() * (1.2 + M * 0.9), 1 + rng() * (3 + 3 * M));
    for (let i = 0; i < L - 2; i++) rubble(5 + rng() * 3, 2 + rng() * 4); // big chunks
    if (flat) { // the whole building lies in a heap over its footprint, highest in the middle
      const heap = (sx, sy, sz, tilt) => {
        const x = at(b.w / 2, 0.85), z = at(b.d / 2, 0.85), mound = b.h * 0.1 * Math.max(0, 1 - Math.max(Math.abs(x) * 2 / b.w, Math.abs(z) * 2 / b.d));
        out.push(row(0, x, Math.max(sy * 0.3, mound * rng()), z, sx, sy, sz, rng() * Math.PI, wall[0], shade(wall[1], 0.65 + rng() * 0.45), 0, (rng() - 0.5) * tilt, (rng() - 0.5) * tilt));
      };
      for (let i = 0; i < 40; i++) heap(3 + rng() * 7, 2 + rng() * 4, 3 + rng() * 7, 1.2);
      for (let i = 0; i < 9; i++) heap(b.w * (0.18 + rng() * 0.2), 1.2, b.d * (0.15 + rng() * 0.2), 0.7);
    }
    return out;
  };

  const pack = list => {
    const buildings = list.map((b, i) => ({name: b.name + '_' + (i + 1), w: b.w, d: b.d, h: b.h, p: b.p.map(p => [...p.slice(0, 10), isWindow(p) ? 1 : 0]), damaged: DAMAGE_NAMES.map((_, i) => damage(b, i + 1))}));
    let id = 2166136261;
    for (const c of JSON.stringify(buildings)) id = Math.imul(id ^ c.charCodeAt(0), 16777619) >>> 0;
    return {version: 1, id: id.toString(16), materials: MATS, fields: ['cylinder','x','y','z','sx','sy','sz','yaw','material','rgb','window'], damagedFields: ['cylinder','x','y','z','sx','sy','sz','yaw','material','rgb','window','pitch','roll'], states: DAMAGE_NAMES, buildings};
  };
  const library = () => { try { const l = JSON.parse(localStorage.getItem('mdltrace.buildings')); return Array.isArray(l) ? l : []; } catch { return []; } };
  return {generate, place, lowDetail, pack, library, isWindow, damage, DAMAGE_NAMES, DEFAULTS, MATS};
})();
