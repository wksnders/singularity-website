/* Every number here except ETCH_X is a percentage of the Paths setup diagram (4205 × 2598) and belongs to that one image: x of its width, y of its height. Recut the board assets and these together. */

export type Box = [x1: number, y1: number, x2: number, y2: number];

export const BOARD_ASPECT = '4205 / 2598';

/** Each Path's column (protocol, character, stack) on the printed diagram, left to right; keyed by boss id. */
export const COLUMNS: Record<string, [number, number]> = {
  'moo-mua': [32, 46.6],
  'ender-blossom': [47.6, 62.2],
  devolver: [66.1, 80.8],
  'xr-81': [81.7, 96.3],
};

/** The column layers are cut LAYER_MARGIN left of each column and LAYER_WIDTH wide; the base layer is the diagram's left BASE_WIDTH. */
export const LAYER_MARGIN = 0.6;
export const LAYER_WIDTH = 15.8;
export const BASE_WIDTH = 30;

const STACK_FOOT = 84.6;

export const stackOf = (id: string): Box => [COLUMNS[id][0] + 1.8, 61.2, COLUMNS[id][1] - 1.9, STACK_FOOT];
export const protocolOf = (id: string): Box => [COLUMNS[id][0] + 2.8, 18.4, COLUMNS[id][1] - 1.2, 25.6];

const spans = Object.values(COLUMNS);
/** The bare slate under the Path columns' stacks: from the leftmost column to the rightmost, down to the diagram's foot. */
export const TRAY: Box = [Math.min(...spans.map(([x1]) => x1)), STACK_FOOT, Math.max(...spans.map(([, x2]) => x2)), 100];

export const AREAS = {
  squadOmega: [31.4, 24.2, 62.8, 58.7],
  squadTheta: [65.5, 24.2, 96.9, 58.7],
  mutations: [3.1, 6.3, 14.4, 30.3],
  architech: [3.1, 38.4, 14.4, 62.2],
  commonCards: [3.1, 70.6, 14.4, 94.4],
  sealingTalismans: [16.6, 6.3, 27.9, 30.3],
  ravenousDead: [16.6, 38.4, 27.9, 62.2],
  assaultDeck: [16.6, 70.6, 27.9, 94.4],
} satisfies Record<string, Box>;

export type Area = keyof typeof AREAS;

/** Centre of the carved circle, as a percentage of the whole board box with its padding (not of the diagram): between the two squads. */
export const ETCH_X = 63.4;

/** The reshuffle pill: x is the midpoint of the two squad areas, y their top edge (the CSS lifts it above their labels). */
export const SHUFFLE_AT = { x: (AREAS.squadOmega[0] + AREAS.squadTheta[2]) / 2, y: AREAS.squadOmega[1] };

/** Step VII's first-game advice, each beside the deck it is about: x just right of the deck, y its middle. Keys name strings in `incursion.common.difficulty`. */
export const DIFFICULTY_CALLOUTS = [
  { area: 'mutations', effect: 'harder', advice: 'leaveOut' },
  { area: 'architech', effect: 'easier', advice: 'drawOne' },
].map((c) => {
  const [, y1, x2, y2] = AREAS[c.area as Area];
  return { ...c, area: c.area as Area, x: x2 + 1.2, y: (y1 + y2) / 2 };
});

/** A lit area; `pathId` makes it follow its Path's column when the squads are re-dealt. */
export interface Region {
  box: Box;
  label?: string;
  pathId?: string;
}

export interface Callout {
  x: number;
  y: number;
  effect: string;
  advice: string;
}
