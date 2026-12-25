import { easeInOut } from '@/site/easing';

/* The files in data/strands are generated together with data/invader*.json and the drawings in assets/invader: moving one by hand parts it from the rest. */
export interface StrandData {
  /** x, y, width, height of everything the strand draws at any time. */
  box: number[];
  dots: number[];
  rungs: number[];
}

const DOT_FIELDS = 9;
const RUNG_FIELDS = 10;
/** Seconds a dot takes across its track. */
const SWEEP = 7;
/** Seconds of a dot's whole breath, through BREATH's five keys of scale and opacity. */
const BREATH_LENGTH = 14;
const BREATH = [[0.78, 0.72], [1.05, 1], [0.78, 0.72], [0.5, 0.38], [0.78, 0.72]];

export interface StrandDot {
  x: number;
  y: number;
  cos: number;
  sin: number;
  opacity: number;
  from: number;
  travel: number;
  radius: number;
  delay: number;
  /** Index into DnaStrand's PALETTES. */
  palette: number;
  glow: boolean;
}

export interface StrandRung {
  x: number;
  y: number;
  cos: number;
  sin: number;
  opacity: number;
  left: number;
  width: number;
  delay: number;
  /** Index into DnaStrand's RUNG_TINTS. */
  tint: number;
  alpha: number;
  step: number;
}

export function readStrand(data: StrandData): { dots: StrandDot[]; rungs: StrandRung[] } {
  const dots: StrandDot[] = [];
  for (let i = 0; i < data.dots.length; i += DOT_FIELDS) {
    const [x, y, angle, opacity, from, travel, size, delay, look] = data.dots.slice(i, i + DOT_FIELDS);
    dots.push({
      x, y, cos: Math.cos(angle / 1000), sin: Math.sin(angle / 1000), opacity: opacity / 100, from, travel,
      radius: size / 20, delay: delay / 100, palette: look >> 1, glow: (look & 1) === 1,
    });
  }
  const rungs: StrandRung[] = [];
  for (let i = 0; i < data.rungs.length; i += RUNG_FIELDS) {
    const [x, y, angle, opacity, left, width, delay, tint, alpha, step] = data.rungs.slice(i, i + RUNG_FIELDS);
    rungs.push({
      x, y, cos: Math.cos(angle / 1000), sin: Math.sin(angle / 1000), opacity: opacity / 100, left, width,
      delay: delay / 100, tint, alpha: alpha / 100, step: step / 10,
    });
  }
  return { dots, rungs };
}

/** A double helix along the line `at` draws, 0 to 1, with a rung every `rung` steps and thinning by `taper` on the way. It writes the fields `readStrand` reads, in the same order and scales. */
export function helix({ steps, turns, reach, size, rung, taper = 0 }: { steps: number; turns: number; reach: number; size: number; rung: number; taper?: number }, at: (share: number) => [x: number, y: number]) {
  const dots: number[] = [];
  const rungs: number[] = [];
  for (let i = 0; i < steps; i++) {
    const share = i / steps;
    const [x, y] = at(share);
    const [ahead, below] = at(share + 0.001);
    const place = [x, y, (Math.atan2(below - y, ahead - x) + Math.PI / 2) * 1000];
    const out = reach * (1 - taper * share);
    /* In a breath a dot crosses and comes back, so its delay says where round the helix it is. */
    const delay = share * turns * BREATH_LENGTH;
    for (const side of [0, 1]) dots.push(...place, 100, -out, 2 * out, size * (1 - taper * share), (delay + (side * BREATH_LENGTH) / 2) * 100, side * 2);
    if (i % rung === 0) rungs.push(...place, 60, -out, 2 * out, delay * 100, 0, 70, 30);
  }
  return { dots, rungs };
}

/* Sampled once: a strand eases thousands of points a frame. */
const EASE_SAMPLES = 200;
const EASE = Array.from({ length: EASE_SAMPLES + 1 }, (_, i) => easeInOut(i / EASE_SAMPLES));
const ease = (x: number) => EASE[Math.round(Math.min(1, Math.max(0, x)) * EASE_SAMPLES)];

const wrap = (value: number, length: number) => ((value % length) + length) % length;
/** 0 to 1 and back over two sweeps. */
const swing = (t: number) => {
  const p = wrap(t / SWEEP, 2);
  return ease(p < 1 ? p : 2 - p);
};

/** Where a dot is at `t` seconds: its centre, radius and opacity. */
export function dotAt(dot: StrandDot, t: number): { x: number; y: number; r: number; alpha: number } {
  const time = t + dot.delay;
  const along = dot.from + swing(time) * dot.travel;
  const p = (wrap(time, BREATH_LENGTH) / BREATH_LENGTH) * (BREATH.length - 1);
  const i = Math.floor(p);
  const f = p - i;
  const [scale, opacity] = [0, 1].map((k) => BREATH[i][k] + (BREATH[i + 1][k] - BREATH[i][k]) * f);
  return { x: dot.x + along * dot.cos, y: dot.y + along * dot.sin, r: dot.radius * scale, alpha: dot.opacity * opacity };
}

/** The centres of a rung's points at `t` seconds. */
export function rungAt(rung: StrandRung, t: number): [x: number, y: number][] {
  const squash = 1 - 2 * swing(t + rung.delay);
  const half = rung.width / 2;
  return Array.from({ length: Math.max(1, Math.floor(rung.width / rung.step)) }, (_, j) => {
    const along = (-half + (j + 0.5) * rung.step) * squash + rung.left + half;
    return [rung.x + along * rung.cos, rung.y + along * rung.sin];
  });
}
