import type { Grown } from './threads';

/** A 2x3 affine, [a, b, c, d, tx, ty]: x' = a·x + b·y + tx, y' = c·x + d·y + ty. */
export type Affine = [number, number, number, number, number, number];

export interface PoseObject {
  k: 'mon' | 'fig' | 'twin' | 'socket' | 'piece' | 'watcher' | 'mist' | 'veins';
  id: string;
  /** 'own' for his monitor, 'seat:<who>' for a clone of it, '' for anything else. */
  role: string;
  /** Which of the three it travels with to the hero, if any. */
  who: '' | 'first' | 'face-high' | 'words';
  /** Where it sat at the click: its source px to the reference window's px. */
  rest?: Affine;
}

export interface Shows {
  /** A monitor's program: [step, characters typed]. */
  pg?: [number, number];
  /** A monitor's count step, 0–23. */
  cn?: number;
  /** A monitor's signal: [ms since the switch-off, the static's clock, mode, 1 for a window]. */
  sg?: [number, number, number, number];
  /** How far his monitor's glass has emptied. */
  em?: number;
  /** Whether his face shows on a monitor's glass. */
  gl?: number;
  /** How far his face shows on it. */
  fw?: number;
  /** A monitor's view of his figure: [monitor px to figure px (6), opacity, 'body' | 'bodyf']. */
  vw?: [number, number, number, number, number, number, number, 'body' | 'bodyf'];
  /** The monitor's glass is a window onto the painting. */
  wd?: number;
  /** A watcher's light, 0–1. */
  lt?: number;
  /** A figure's reveal: [0, opacity], [1, y, soft], [2, t], [3, t, shift] or [4, t, x] (back two). */
  rv?: number[];
  /** A figure's lift, 0–1. */
  lf?: number;
  /** How far a figure's foot fades into the hero's ground. */
  ft?: number;
}

export interface Pose {
  /** Index into `objects`. */
  o: number;
  m: Affine | null;
  alpha: number;
  p: Shows;
}

/** A cut of the heap figure, in figure px. */
export interface Sprite {
  o: [number, number];
  size: [number, number];
  /** An inline data URL: the CDN sends no CORS header. */
  mask: string;
}

export interface PoseTable {
  /** The reference window's width, px. */
  W: number;
  /** Frames per played second. */
  fps: number;
  /** Played ms. */
  total: number;
  /** Played ms. */
  growEnd: number;
  /** The first half's threads, in the reference window. */
  threads: Grown;
  /** The second half's veins. */
  veins: {
    /** Veins' clock ms when all have let go. */
    total: number;
    /** Per vein, x0, y0, x1, y1, width (reference px) and when it lights (veins' clock ms). */
    segs: number[];
  };
  /** Played ms. */
  march?: [number, number];
  /** The point on a figure (figure px) whose distance from his face sets the near rule. */
  ANCHOR: [number, number];
  twins: Record<string, Sprite>;
  strip?: { pieces: (Sprite & { i: number })[] };
  built?: Record<string, { flip: boolean; top_rows: number | null; sockets: Record<string, Sprite> }>;
  /** x0, y0, x1, y1 in reference px. */
  monitors: Record<string, { rect: [number, number, number, number] }>;
  objects: PoseObject[];
  /** Time maps at quarter figure size: base64 uint16 per px, 65535 = no time. */
  maps: Record<string, { w: number; h: number; data: string }>;
  /** Per frame, per drawing: [object, a, b, c, d, tx, ty, alpha, what it shows]. */
  frames: (number | null | Record<string, unknown>)[][][];
}

export interface Sampled {
  /** In paint order, back to front. */
  draws: Pose[];
}

type Loose = Record<string, unknown>;

const UNREAD = new Set(['g', 'fx', 'ck', 'sb']);

export interface Flights {
  /** Played ms of each figure's first lift. */
  liftAt: Map<string, number>;
  /** Per seat monitor, figure px per source px against him: the median once fully lifted. */
  seatScale: Map<number, number>;
}

export function prepare(table: PoseTable) {
  const frames = table.frames.map((recs) =>
    recs.map((r) => {
      const [o, a, b, c, d, tx, ty, alpha, raw] = r as [number, number | null, number, number, number, number, number, number, Loose];
      const p: Loose = {};
      for (const key of Object.keys(raw)) if (!UNREAD.has(key)) p[key] = raw[key];
      return { o, m: a === null ? null : ([a, b, c, d, tx, ty] as Affine), alpha, p: p as Shows, keys: Object.keys(p) };
    }),
  );
  const index = frames.map((recs) => new Map(recs.map((r) => [r.o, r])));
  const flights = readFlights(table, frames);
  const mix = (x: number, y: number, w: number) => x + (y - x) * w;
  const mixParams = (from: Shows, keys: string[], to: Shows | undefined, w: number): Shows => {
    if (!to) return from;
    const p = from as Loose;
    const q = to as Loose;
    const out: Loose = {};
    for (let k = 0; k < keys.length; k++) {
      const key = keys[k];
      const v = p[key];
      const u = q[key];
      if (typeof v === 'number' && typeof u === 'number') out[key] = mix(v, u, w);
      else if (Array.isArray(v) && Array.isArray(u) && v.length === u.length) {
        const arr = new Array(v.length);
        for (let i = 0; i < v.length; i++) {
          const x = v[i];
          const y = u[i];
          arr[i] = typeof x === 'number' && typeof y === 'number' ? mix(x, y, w) : x;
        }
        out[key] = arr;
      } else out[key] = v;
    }
    return out as Shows;
  };

  const sample = (t: number): Sampled => {
    const at = Math.max(0, Math.min(frames.length - 1, (t / 1000) * table.fps));
    const i0 = Math.floor(at);
    const i1 = Math.min(frames.length - 1, i0 + 1);
    const w = at - i0;
    const near = w < 0.5 ? i0 : i1;
    const recs = frames[near];
    const draws: Pose[] = new Array(recs.length);
    for (let k = 0; k < recs.length; k++) {
      const r = recs[k];
      const a = index[i0].get(r.o);
      const b = index[i1].get(r.o);
      if (i0 === i1 || !a || !b || !a.m || !b.m) {
        draws[k] = r;
        continue;
      }
      const am = a.m;
      const bm = b.m;
      const m: Affine = [mix(am[0], bm[0], w), mix(am[1], bm[1], w), mix(am[2], bm[2], w), mix(am[3], bm[3], w), mix(am[4], bm[4], w), mix(am[5], bm[5], w)];
      draws[k] = { o: r.o, m, alpha: mix(a.alpha, b.alpha, w), p: mixParams(a.p, a.keys, b.p, w) };
    }
    return { draws };
  };
  return Object.assign(sample, { flights });
}

export type Sample = ReturnType<typeof prepare>;

function readFlights(table: PoseTable, frames: Pose[][]): Flights {
  const objects = table.objects;
  const figureOf = (recs: Pose[], who: string) => recs.find((r) => objects[r.o]?.k === 'fig' && objects[r.o].who === who);
  const liftAt = new Map<string, number>();
  for (const who of new Set(objects.map((ob) => ob.who))) {
    const f = frames.findIndex((recs) => (figureOf(recs, who)?.p.lf ?? 0) > 0);
    if (who && f >= 0) liftAt.set(who, f * (1000 / table.fps));
  }
  const seatScale = new Map<number, number>();
  objects.forEach((ob, o) => {
    if (!ob.role.startsWith('seat')) return;
    const scales: number[] = [];
    for (const recs of frames) {
      const seat = recs.find((r) => r.o === o)?.m;
      const fig = figureOf(recs, ob.who);
      if (!seat || !fig?.m || fig.p.lf !== 1) continue;
      const q = compose(invert(fig.m), seat);
      scales.push(Math.hypot(q[0], q[2]));
    }
    if (!scales.length) return;
    scales.sort((a, b) => a - b);
    seatScale.set(o, scales[scales.length >> 1]);
  });
  return { liftAt, seatScale };
}

export const apply = (m: Affine, x: number, y: number): [number, number] => [m[0] * x + m[1] * y + m[4], m[2] * x + m[3] * y + m[5]];

export const compose = (p: Affine, q: Affine): Affine => [
  p[0] * q[0] + p[1] * q[2],
  p[0] * q[1] + p[1] * q[3],
  p[2] * q[0] + p[3] * q[2],
  p[2] * q[1] + p[3] * q[3],
  p[0] * q[4] + p[1] * q[5] + p[4],
  p[2] * q[4] + p[3] * q[5] + p[5],
];

export function invert(m: Affine): Affine {
  const det = m[0] * m[3] - m[1] * m[2];
  const a = m[3] / det;
  const b = -m[1] / det;
  const c = -m[2] / det;
  const d = m[0] / det;
  return [a, b, c, d, -(a * m[4] + b * m[5]), -(c * m[4] + d * m[5])];
}

export const mixAffine = (p: Affine, q: Affine, w: number): Affine => p.map((v, i) => v + (q[i] - v) * w) as Affine;

/** The reference window's px to this window's. */
export const similarity = (s: number, from: [number, number], to: [number, number]): Affine => [s, 0, 0, s, to[0] - s * from[0], to[1] - s * from[1]];

/** Moves a table affine, sampled at pixel indices, to the browser's pixel centres. */
export const toBrowser = (m: Affine): Affine => [m[0], m[1], m[2], m[3], m[4] + 0.5 - 0.5 * (m[0] + m[1]), m[5] + 0.5 - 0.5 * (m[2] + m[3])];

/** A time map from the table: run-length pairs (value, count) of uint16, as base64. */
export function decodeMap(map: { w: number; h: number; data: string }): Uint16Array {
  const bytes = Uint8Array.from(atob(map.data), (c) => c.charCodeAt(0));
  const runs = new Uint16Array(bytes.buffer);
  const out = new Uint16Array(map.w * map.h);
  for (let r = 0, at = 0; r < runs.length; r += 2) {
    out.fill(runs[r], at, at + runs[r + 1]);
    at += runs[r + 1];
  }
  return out;
}
