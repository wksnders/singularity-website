/* The drawing of the ring on the Incursions page, in its SVG's own units: a player's slice is three strokes for their own steps, then the Incursion's stretch. Angles are degrees clockwise from 3 o'clock. */
export const ROUND_BOSSES = ['paths-of-terminus', 'calebrena', 'invader'] as const;
export type RoundBoss = (typeof ROUND_BOSSES)[number];

export const ROUND_PLAYERS = [1, 2, 3, 4];

/** Start-Up, Activation, Refresh, Incursion, End of turn. */
export const STEPS = 5;
/** The Incursion's step within a turn; the ones before it have a stroke each. */
export const STRIKE = 3;

export const playerAt = (at: number) => Math.floor(at / STEPS);
export const phaseAt = (at: number) => at % STEPS;

/** Whether the Incursion is on this player now, and whether it has been since the round began. */
export const struck = (at: number, player: number) => ({
  'is-hit': at === player * STEPS + STRIKE,
  'is-held': at >= player * STEPS + STRIKE,
});

export const VIEW = { x: -14, y: -26, width: 668, height: 692 };
export const CENTRE = 320;
const RING = 214;
export const CORE = 132;
export const FACE = 35;
export const SEAT = 272;
/** The middle of the portrait at 12 o'clock: every strike is drawn there and turned to its player. */
export const TOP = CENTRE - SEAT;

/** From the ring's middle line to each edge of the Incursion's stretch; `.c-round-paths__bed` is twice this wide. */
const EDGE = 11;
/** The radii of the circles each Incursion draws round the middle, and of the seal Paths leaves round a portrait. */
export const RITE = { inner: 139, ticks: 147, outer: 155 };
export const WHEEL = { inner: 138, outer: 145 };
export const SEAL = { inner: 42, outer: 48 };

type Point = [x: number, y: number];

const n = (value: number) => Number(value.toFixed(1));
const xy = ([x, y]: Point) => `${n(x)} ${n(y)}`;
const rad = (deg: number) => (deg * Math.PI) / 180;
const list = <T>(count: number, of: (i: number) => T): T[] => Array.from({ length: count }, (_, i) => of(i));

const polar = (r: number, deg: number, y = CENTRE): Point => [CENTRE + r * Math.cos(rad(deg)), y + r * Math.sin(rad(deg))];

const line = (points: Point[]) => `M${points.map(xy).join('L')}`;
const at = (r: number, deg: number) => xy(polar(r, deg));

function arc(r: number, from: number, to: number): string {
  return `M${at(r, from)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${at(r, to)}`;
}

const diamond = ([x, y]: Point, r: number) => `${line([[x, y - r], [x + r, y], [x, y + r], [x - r, y]])}Z`;

export interface Slice {
  /** How far a drawing made for 12 o'clock turns to reach this player. */
  turn: number;
  seat: Point;
  strokes: string[];
  /** The Incursion's stretch: its two ends, its middle line and where its mark stands. */
  from: number;
  to: number;
  stretch: string;
  mark: Point;
}

export function slices(players: number): Slice[] {
  const slice = 360 / players;
  const gap = Math.min(5, slice * 0.045);
  const own = slice * 0.64 - gap;
  const theirs = slice * 0.36 - gap;
  const stroke = (own - 4) / STRIKE;
  return list(players, (player) => {
    const turn = player * slice;
    const start = turn - 90 - own / 2;
    const from = start + own + gap;
    const to = from + theirs;
    return {
      turn,
      seat: polar(SEAT, turn - 90),
      strokes: list(STRIKE, (i) => arc(RING, start + i * (stroke + 2), start + i * (stroke + 2) + stroke)),
      from,
      to,
      stretch: arc(RING, from, to),
      mark: polar(RING, from + theirs / 2),
    };
  });
}

/* Paths: a stretch of ritual circle, two carved lines with ticks between them and a point at each end. */
export function rite(from: number, to: number) {
  const count = Math.round((to - from) / 2.6);
  const ticks = list(count - 1, (i) => {
    const deg = from + ((to - from) * (i + 1)) / count;
    return line([polar(RING - 5, deg), polar(RING + 5, deg)]);
  });
  return {
    bed: arc(RING, from, to),
    lines: [arc(RING - EDGE, from, to), arc(RING + EDGE, from, to), ...ticks].join(''),
    points: diamond(polar(RING, from), 9) + diamond(polar(RING, to), 9),
  };
}

const CORNERS = [45, 135, 225, 315];
export const riteSquare = `${line(CORNERS.map((deg) => polar(RING, deg)))}Z`;
export const ritePoints = CORNERS.map((deg) => diamond(polar(RITE.outer, deg), 7)).join('');
export const sealPoints = [0, 90, 180, 270].map((deg) => diamond(polar((SEAL.inner + SEAL.outer) / 2, deg, TOP), 6)).join('');

/** A blow from the Incursion to the portrait, from the left (-1) or the right (1). */
export const blow = (side: -1 | 1) => {
  const p = (x: number, y: number) => xy([CENTRE + side * x, y]);
  return `M${p(74, CENTRE - 116)}Q${p(62, TOP + 76)} ${p(17, TOP + 26)}Q${p(46, TOP + 84)} ${p(60, CENTRE - 122)}Z`;
};

/* Calebrena: a lattice girder, and the cage she builds round a portrait. */
export function girder(from: number, to: number): string {
  const bays = Math.max(3, Math.round((to - from) / 7));
  const p = (i: number, side: number) => polar(RING + side * EDGE, from + ((to - from) * i) / bays);
  return [
    arc(RING - EDGE, from, to),
    arc(RING + EDGE, from, to),
    ...list(bays, (i) => (i % 2 ? line([p(i, 1), p(i + 1, -1)]) : line([p(i, -1), p(i + 1, 1)]))),
    line([p(0, -1), p(0, 1)]),
    line([p(bays, -1), p(bays, 1)]),
  ].join('');
}

export const wheelSpokes = list(24, (i) => line([polar(WHEEL.inner, i * 15), polar(WHEEL.outer, i * 15)])).join('');

const cageCorner = (i: number, r: number) => polar(r, i * 36 - 90, TOP);
export const cageHull = `${line(list(10, (i) => cageCorner(i, 55)))}Z`;
export const cageStruts = list(5, (i) => line([cageCorner(i * 2, 55), cageCorner(i * 2, FACE + 2)]));

/* Invader: a double helix, along the ring, round the middle and out to a portrait. */
export function helixArc(from: number, to: number) {
  const count = Math.round((to - from) / 1.5);
  const p = (i: number, phase: number) => {
    const deg = from + ((to - from) * i) / count;
    return polar(RING + EDGE * Math.sin(rad(((deg - from) / 34) * 360) + phase), deg);
  };
  return {
    strands: [0, Math.PI].map((phase) => line(list(count + 1, (i) => p(i, phase)))),
    rungs: list(Math.ceil((count - 1) / 3), (i) => line([p(1 + i * 3, 0), p(1 + i * 3, Math.PI)])).join(''),
  };
}

export const helixHalo = [0, Math.PI].map((phase) => `${line(list(181, (i) => polar(CORE + 8 + 5 * Math.sin(rad(i * 14) + phase), i * 2)))}Z`);

type Curve = [Point, Point, Point, Point];

/** A point `t` of the way along a cubic curve, with the unit vector across it. */
function along([p0, p1, p2, p3]: Curve, t: number): { point: Point; across: Point } {
  const u = 1 - t;
  const on = (k: 0 | 1) => u ** 3 * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t ** 3 * p3[k];
  const slope = (k: 0 | 1) => 3 * u * u * (p1[k] - p0[k]) + 6 * u * t * (p2[k] - p1[k]) + 3 * t * t * (p3[k] - p2[k]);
  const length = Math.hypot(slope(0), slope(1)) || 1;
  return { point: [on(0), on(1)], across: [-slope(1) / length, slope(0) / length] };
}

const STRAND = { pairs: 20, reach: 8, turns: 1.7, dot: 4.4, taper: 0.3 };

/* `order` runs from 0 at the Incursion to 100 at the portrait, so the strand can grow along it. */
function strand(curve: Curve) {
  const pairs = list(STRAND.pairs, (i) => {
    const t = i / (STRAND.pairs - 1);
    const { point, across } = along(curve, t);
    const thin = 1 - STRAND.taper * t;
    const ends = [0, Math.PI].map((phase) => {
      const a = t * STRAND.turns * 2 * Math.PI + phase;
      const out = STRAND.reach * thin * Math.sin(a);
      return { x: n(point[0] + across[0] * out), y: n(point[1] + across[1] * out), r: n(STRAND.dot * thin * (0.72 + 0.34 * Math.cos(a))) };
    });
    return { order: n(t * 100), ends };
  });
  return { pairs, rungs: pairs.filter((_, i) => i % 2 === 0) };
}

export const strands = (
  [
    [[-74, CENTRE - 100], [-128, CENTRE - 170], [-70, TOP + 92], [-27, TOP + 25]],
    [[74, CENTRE - 100], [118, CENTRE - 176], [76, TOP + 84], [28, TOP + 24]],
  ] as Curve[]
).map((curve) => strand(curve.map(([x, y]) => [CENTRE + x, y]) as Curve));

export const growths = ([[8, 9], [34, 12], [60, 9], [90, 13], [118, 9], [146, 12], [172, 9]] as const).map(([deg, r]) => {
  const [x, y] = polar(37, deg, TOP);
  return { x: n(x), y: n(y), r };
});
