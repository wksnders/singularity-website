
export interface ThreadLook {
  /** Glow blur, px at the desktop's fineness. */
  glowRadius: number;
  /** The glow's opacity, and how fast a thread's light reaches it. */
  glow: number;
  glowGain: number;
  /** How dark the thread itself is drawn. */
  core: number;
  /** Ms a thread stays full after it lights, then ms it fades over. */
  life: [number, number];
  /** Ms a tip stays bright, its blur (px), and its gain. */
  tip: [number, number, number];
}

export interface Threads {
  /** x0, y0, x1, y1, width, time: when it lights, on the threads' own clock. */
  segments: Float32Array;
  count: number;
  /** When each `cell`-px cell goes, on the same clock. */
  cells: Float32Array;
  cols: number;
  rows: number;
  cell: number;
  end: number;
  /** drawThreads fades the threads out from 380 to 120 ms before this. */
  total: number;
}

const SPEC = {
  /** Exponent on how far a thread has run, for when it arrives. */
  gamma: 1.15,
  /** Exponent on a cell's distance from its thread, for how long it waits. */
  fillCurve: 1.1,
  /** Ms of the threads' clock before the stretch, either way. */
  jitter: 36,
  /** How long every cell waits after its thread arrives, before the stretch. */
  beat: 280,
  /** Per block: [cells across, ms ahead of the stretch, share of blocks, most cells from a thread]. */
  blocks: [
    [4, 110, 0.1, 5],
    [2, 80, 0.14, 9],
    [1, 50, 0.12, 16],
  ],
  /** Ms the threads stay after the last cell goes. */
  tail: 150,
};

export const THREAD_LOOK: ThreadLook = { glowRadius: 4, glow: 0.7, glowGain: 1.8, core: 0.9, life: [300, 280], tip: [80, 1.4, 2.4] };

/** Seeded numbers in [0, 1), so a run goes the same way every time. */
export function numbers(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Threads already grown elsewhere. */
export interface Grown {
  /** The point they grew about. */
  from: [number, number];
  /** How far the window reached from `from`. */
  reach: number;
  /** Per thread: x0, y0, x1, y1, width, length so far. */
  segs: number[];
}

/**
 * @param cell Window px.
 * @param scale Window px per reference px.
 * @param veinMs When the furthest thread arrives.
 * @param totalMs When the last cell goes.
 * @param fill Ms a cell waits per cell of distance.
 */
export function growThreads(w: number, h: number, from: [number, number], cell: number, scale: number, veinMs: number, totalMs: number, fill: number, grown: Grown, seed = 5): Threads {
  const random = numbers(seed);
  const segs: number[] = [];
  const g = grown.segs;
  const at = (v: number, i: number) => from[i] + (v - grown.from[i]) * scale;
  for (let i = 0; i < g.length; i += 6) segs.push(at(g[i], 0), at(g[i + 1], 1), at(g[i + 2], 0), at(g[i + 3], 1), g[i + 4] * scale, g[i + 5] * scale);

  const reach = grown.reach * scale;
  const when = (plen: number) => (Math.min(plen, reach * 1.15) / reach) ** SPEC.gamma * veinMs;
  const cols = Math.ceil(w / cell);
  const rows = Math.ceil(h / cell);
  const n = cols * rows;
  const birth = new Float32Array(n).fill(Infinity);
  for (let s = 0; s < segs.length; s += 6) {
    const [x0, y0, x1, y1, , plen] = segs.slice(s, s + 6);
    const t = when(plen);
    for (let k = 0; k <= 5; k++) {
      const c = Math.floor((x0 + ((x1 - x0) * k) / 5) / cell);
      const r = Math.floor((y0 + ((y1 - y0) * k) / 5) / cell);
      if (c >= 0 && c < cols && r >= 0 && r < rows) birth[r * cols + c] = Math.min(birth[r * cols + c], t);
    }
  }

  const dist = new Float32Array(n).fill(Infinity);
  const seedTime = new Float32Array(n).fill(Infinity);
  for (let i = 0; i < n; i++) {
    if (birth[i] < Infinity) {
      dist[i] = 0;
      seedTime[i] = birth[i];
    }
  }
  const STRAIGHT = 1;
  const DIAGONAL = Math.SQRT2;
  const relax = (i: number, j: number, d: number) => {
    if (dist[j] + d < dist[i]) {
      dist[i] = dist[j] + d;
      seedTime[i] = seedTime[j];
    }
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (c > 0) relax(i, i - 1, STRAIGHT);
      if (r > 0) {
        relax(i, i - cols, STRAIGHT);
        if (c > 0) relax(i, i - cols - 1, DIAGONAL);
        if (c < cols - 1) relax(i, i - cols + 1, DIAGONAL);
      }
    }
  }
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = cols - 1; c >= 0; c--) {
      const i = r * cols + c;
      if (c < cols - 1) relax(i, i + 1, STRAIGHT);
      if (r < rows - 1) {
        relax(i, i + cols, STRAIGHT);
        if (c < cols - 1) relax(i, i + cols + 1, DIAGONAL);
        if (c > 0) relax(i, i + cols - 1, DIAGONAL);
      }
    }
  }

  const cells = new Float32Array(n);
  for (let i = 0; i < n; i++) cells[i] = seedTime[i] + SPEC.beat + dist[i] ** SPEC.fillCurve * fill + (random() - 0.5) * SPEC.jitter;
  for (const [size, lead, share, near] of SPEC.blocks) {
    for (let r = 0; r < rows; r += size) {
      for (let c = 0; c < cols; c += size) {
        if (random() >= share || dist[r * cols + c] >= near) continue;
        let low = Infinity;
        for (let y = r; y < Math.min(rows, r + size); y++) for (let x = c; x < Math.min(cols, c + size); x++) low = Math.min(low, cells[y * cols + x]);
        const to = low - lead * (0.4 + 0.6 * random());
        for (let y = r; y < Math.min(rows, r + size); y++) for (let x = c; x < Math.min(cols, c + size); x++) cells[y * cols + x] = to;
      }
    }
  }
  let latest = 0;
  for (let i = 0; i < n; i++) {
    cells[i] = Math.max(0, cells[i]);
    latest = Math.max(latest, cells[i]);
  }
  const k = totalMs / latest;
  for (let i = 0; i < n; i++) cells[i] *= k;
  const count = segs.length / 6;
  const segments = new Float32Array(count * 6);
  for (let s = 0; s < count; s++) {
    segments.set(segs.slice(s * 6, s * 6 + 5), s * 6);
    segments[s * 6 + 5] = when(segs[s * 6 + 5]) * k;
  }
  return { segments, count, cells, cols, rows, cell, end: totalMs, total: totalMs + SPEC.tail };
}

/** Indices of `times` in time order, right only for times of 0 or more. */
export function timeOrder(times: Float32Array): Uint32Array {
  const n = times.length;
  const bits = new Uint32Array(times.buffer, times.byteOffset, n);
  const below = 2 ** Math.ceil(Math.log2(n + 1));
  const keys = new Float64Array(n);
  for (let i = 0; i < n; i++) keys[i] = bits[i] * below + i;
  keys.sort();
  const order = new Uint32Array(n);
  for (let i = 0; i < n; i++) order[i] = keys[i] % below;
  return order;
}

export interface FieldArgs {
  w: number;
  h: number;
  from: [number, number];
  cell: number;
  scale: number;
  vein: number;
  total: number;
  fill: number;
  grown: Grown;
}

export interface Field {
  threads: Threads;
  order: Uint32Array;
  last: number;
}

export function computeField(a: FieldArgs): Field {
  const threads = growThreads(a.w, a.h, a.from, a.cell, a.scale, a.vein, a.total, a.fill, a.grown);
  let last = -Infinity;
  for (const c of threads.cells) last = Math.max(last, c);
  return { threads, order: timeOrder(threads.cells), last };
}

/**
 * Threads with their times set, placed by `place`, a uniform scale and a shift.
 * @param total When all have let go.
 */
export function threadsFrom(segs: number[], place: (x: number, y: number) => [number, number], scale: number, total: number): Threads {
  const count = segs.length / 6;
  const segments = new Float32Array(segs.length);
  for (let i = 0; i < count; i++) {
    const [x0, y0] = place(segs[i * 6], segs[i * 6 + 1]);
    const [x1, y1] = place(segs[i * 6 + 2], segs[i * 6 + 3]);
    segments.set([x0, y0, x1, y1, segs[i * 6 + 4] * scale, segs[i * 6 + 5]], i * 6);
  }
  return { segments, count, cells: new Float32Array(0), cols: 0, rows: 0, cell: 1, end: total, total };
}

/** How many brightness steps a thread's light is rounded to. */
export const LEVELS = 12;

const level = (alpha: number) => Math.round(Math.min(1, alpha) * LEVELS);

/**
 * Calls `lit` per segment lit at `clock`, with brightness steps from 0 (not drawn) to LEVELS.
 * @returns False when none can be lit.
 */
export function eachLit(th: Threads, clock: number, look: ThreadLook, lit: (i: number, glow: number, tip: number, core: number) => void): boolean {
  const fade = 1 - Math.min(1, Math.max(0, (clock - (th.total - 380)) / 260));
  if (fade <= 0 || clock < 0) return false;
  const s = th.segments;
  for (let i = 0; i < th.count; i++) {
    const at = s[i * 6 + 5];
    if (at > clock) continue;
    const age = clock - at;
    const shown = Math.min(1, Math.max(0, 1 - (age - look.life[0]) / look.life[1])) * fade;
    const young = Math.max(0, 1 - age / look.tip[0]);
    if (shown <= 0 && young <= 0) continue;
    lit(i, level(Math.min(1, shown * look.glowGain) * look.glow), young > 0 ? level(Math.min(1, young * look.tip[2]) * fade) : 0, level(shown * look.core));
  }
  return true;
}

const blank = new WeakSet<CanvasRenderingContext2D>();

/**
 * Clears each canvas first.
 * @param scales Each canvas's px per window px.
 * @param colours Glow, tips, core.
 */
export function drawThreads(th: Threads, clock: number, layers: [CanvasRenderingContext2D, CanvasRenderingContext2D, CanvasRenderingContext2D], scales: [number, number, number], colours: [string, string, string], look = THREAD_LOOK): void {
  const [glow, tip, core] = layers;
  /* Set every time: resizing a canvas resets its context. */
  layers.forEach((ctx, i) => {
    if (!blank.has(ctx)) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      blank.add(ctx);
    }
    ctx.setTransform(scales[i], 0, 0, scales[i], 0, 0);
    ctx.lineCap = 'round';
    ctx.strokeStyle = colours[i];
  });
  /* Paths by canvas, brightness step and width in half px, in first-seen order. */
  const paths = new Map<number, { ctx: CanvasRenderingContext2D; alpha: number; width: number; path: Path2D }>();
  const add = (ctx: CanvasRenderingContext2D, layer: number, level: number, width: number, x0: number, y0: number, x1: number, y1: number) => {
    if (level <= 0) return;
    const halves = Math.max(1, Math.round(width * 2));
    const key = (layer * (LEVELS + 1) + level) * 0x10000 + halves;
    let entry = paths.get(key);
    if (!entry) paths.set(key, (entry = { ctx, alpha: level / LEVELS, width: halves / 2, path: new Path2D() }));
    entry.path.moveTo(x0, y0);
    entry.path.lineTo(x1, y1);
  };
  const s = th.segments;
  eachLit(th, clock, look, (i, glowLevel, tipLevel, coreLevel) => {
    const x0 = s[i * 6];
    const y0 = s[i * 6 + 1];
    const x1 = s[i * 6 + 2];
    const y1 = s[i * 6 + 3];
    const width = Math.max(1, s[i * 6 + 4]);
    add(core, 0, coreLevel, width, x0, y0, x1, y1);
    /* Twice as wide: the canvas's CSS blur spreads the glow thin. */
    add(glow, 1, glowLevel, width * 2, x0, y0, x1, y1);
    add(tip, 2, tipLevel, width * 2, x0, y0, x1, y1);
  });
  for (const { ctx, alpha, width, path } of paths.values()) {
    blank.delete(ctx);
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.stroke(path);
  }
  for (const ctx of layers) ctx.globalAlpha = 1;
}
