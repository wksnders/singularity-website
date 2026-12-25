/* The drawing of the ring on the Incursions page, in its own units round 0,0. Angles are degrees clockwise from the top. */
import { helix } from '@/site/strandGeometry';
import type { StrandData } from '@/site/strandGeometry';

export const ROUND_BOSSES = ['paths-of-terminus', 'calebrena', 'invader'] as const;
export type RoundBoss = (typeof ROUND_BOSSES)[number];

export const ROUND_PLAYERS = [1, 2, 3, 4];

/** Start-Up, Activation, Refresh, Incursion, End of turn. */
export const STEPS = 5;
export const ACTIVATION = 1;
/** The Incursion's step within a turn. */
export const STRIKE = 3;
export const END = 4;

export const playerAt = (at: number) => Math.floor(at / STEPS);
export const phaseAt = (at: number) => at % STEPS;

/** Whether the Incursion is on this player now, and whether it has been since the round began. */
export const struck = (at: number, player: number) => ({
  'is-hit': at === player * STEPS + STRIKE,
  'is-held': at >= player * STEPS + STRIKE,
});

export const VIEW = { width: 668, height: 692 };
/** How far from the middle a turn's bars run. */
export const RING = 214;
/* A turn's part of the table, from its inner edge to the portraits' middles. */
const MAT = 172;
export const SEAT = 272;

function point(r: number, deg: number): string {
  const a = (deg * Math.PI) / 180;
  return `${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}`;
}

const curve = (r: number, from: number, to: number) => `A${r} ${r} 0 ${Math.abs(to - from) > 180 ? 1 : 0} ${to > from ? 1 : 0} ${point(r, to)}`;
const arc = (r: number, from: number, to: number) => `M${point(r, from)}${curve(r, from, to)}`;

/** Two arrowheads on to the next player, at the top. */
export const ARROW = [-6, 6].map((x) => `M${x - 7} ${-RING - 24}L${x + 7} ${-RING}L${x - 7} ${-RING + 24}`).join('');

/** Round the Incursion's painting. */
export const HALO_HELIX: StrandData = {
  box: [-156, -156, 312, 312],
  ...helix({ steps: 180, turns: 7, reach: 7, size: 40, rung: 9 }, (share) => {
    const a = share * 2 * Math.PI;
    return [143 * Math.sin(a), -143 * Math.cos(a)];
  }),
};

/** From the painting's edge round either side to the portrait at the top. */
const reaching = [-1, 1].map((side) => helix({ steps: 22, turns: 1.7, reach: 8, size: 92, rung: 2, taper: 0.3 }, (share) => [side * (74 - 46 * share + 40 * Math.sin(share * Math.PI)), -100 - 148 * share]));
export const REACHING_HELIX: StrandData = {
  box: [-125, -262, 250, 172],
  dots: reaching.flatMap((strand) => strand.dots),
  rungs: reaching.flatMap((strand) => strand.rungs),
};

export interface Slice {
  /** Where this player sits, where the Incursion's mark stands and where the arrow after this turn does, in degrees. */
  turn: number;
  mark: number;
  close: number;
  /** Start-Up, Activation, Refresh, Incursion. */
  strokes: string[];
  /** This turn's part of the table. */
  mat: string;
}

export function slices(players: number): Slice[] {
  const slice = 360 / players;
  const gap = Math.min(4, slice * 0.035);
  const between = 13;
  /* Start-Up and Refresh, each: a lone player's turn is long enough to dwarf them otherwise. */
  const note = players === 1 ? 6 : 4;
  const own = (slice - gap - between) * 0.74;
  const theirs = (slice - gap - between) * 0.26;
  return Array.from({ length: players }, (_, player) => {
    const turn = player * slice;
    const start = turn - own / 2;
    const end = start + own;
    const from = end + gap;
    const to = from + theirs;
    return {
      turn,
      mark: from + theirs / 2,
      close: to + between / 2,
      strokes: [
        arc(RING, start, start + note),
        arc(RING, start + note + 2.5, end - note - 2.5),
        arc(RING, end - note, end),
        arc(RING, from, to),
      ],
      mat: `${arc(SEAT, start - 1.5, to + 1.5)}L${point(MAT, to + 1.5)}${curve(MAT, to + 1.5, start - 1.5)}Z`,
    };
  });
}
