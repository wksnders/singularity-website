import { allPrograms, cardFace } from '@/data/programs';
import { characterById, invaderArt } from '@/data/universe';
import type { InvaderProgramArt } from '@/data/universe';

/** The containment section's quotes in reading order, by their keys in ui.json, each with the program art the projector shows while it is read. */
export const CONTAINMENT_QUOTES: { key: string; art: InvaderProgramArt }[] = [
  { key: 'everything', art: 'tethers' },
  { key: 'explosives', art: 'fulmination' },
  { key: 'tactile', art: 'coagulated' },
  { key: 'pathogen', art: 'rampant' },
];

/** `label` is a key under `incursion.invader.setup.tray`, with `vars` for its words; a card without one shows its printed `name`. */
export interface TrayCard {
  src: string | null;
  label?: string;
  vars?: Record<string, string>;
  name?: string;
}

const programCard = (cardId: string): TrayCard => ({ src: cardFace(cardId), name: allPrograms.find((program) => program.cardId === cardId)?.name });
const characterCard = (id: string): TrayCard => {
  const character = characterById(id);
  return { src: character?.cardArt.src ?? null, name: character?.name };
};

/** The cards each setup step shows, by rule id. */
export const SETUP_TRAYS: Record<string, TrayCard[]> = {
  'setup-invader': [{ src: invaderArt.cards.invader, label: 'invader' }],
  'setup-patches': [
    { src: invaderArt.cards.invade, label: 'invade' },
    { src: invaderArt.cards.overCorruption, label: 'overCorruption' },
  ],
  'setup-stage-stacks': [
    { src: invaderArt.backs.stages[0], label: 'stageBack' },
    { src: invaderArt.cards.tethers, label: 'stageOne', vars: { name: invaderArt.programs.tethers.name } },
  ],
  'setup-deconstructors': [
    { src: invaderArt.cards.deconstructor, label: 'deconstructor' },
    { src: invaderArt.backs.invader, label: 'deconstructorDown' },
  ],
  'setup-decks': [
    { src: invaderArt.backs.architech, label: 'architech' },
    { src: invaderArt.backs.mutation, label: 'mutation' },
  ],
  'setup-common-programs': ['SC-087P-EN', 'SC-088P-EN', 'SC-089P-EN', 'SC-090P-EN'].map(programCard),
  'setup-difficulty': [
    { src: invaderArt.backs.architech, label: 'architechEasier' },
    { src: invaderArt.backs.mutation, label: 'mutationHarder' },
  ],
  'setup-squads': ['kodama', 'moka', 'calamity'].map(characterCard),
};

export type TableGroup = 'invader' | 'patches' | 'stage' | 'deconstructors' | 'decks' | 'common' | 'squads';

/** A card standing on the setup table: `x` and `y` are its foot on the 1040 by 800 glass, and `stack` is how many are piled. */
export interface TablePiece {
  key: string;
  group: TableGroup;
  /** A key under `incursion.invader.setup.areas`. */
  label: string;
  n?: number;
  src: string;
  x: number;
  y: number;
  width: number;
  stack: number;
  hot?: boolean;
  /** The fewest Deconstructors it shows with. */
  from?: number;
  /** Invader's two sides: only the one he is on shows. */
  faceDown?: boolean;
}

const BACK_ROW = 360;
const FRONT_ROW = 690;

export const TABLE_PIECES: TablePiece[] = [
  ...invaderArt.backs.stages.map((src, i): TablePiece => ({ key: `stage-${i + 1}`, group: 'stage', label: 'stage', n: i + 1, src, x: 90 + 100 * i, y: BACK_ROW, width: 72, stack: 4 })),
  { key: 'invader-down', group: 'invader', label: 'invaderDown', src: invaderArt.backs.invader, x: 520, y: BACK_ROW, width: 82, stack: 1, faceDown: true },
  { key: 'invader', group: 'invader', label: 'invader', src: invaderArt.cards.invader, x: 520, y: BACK_ROW, width: 82, stack: 1, hot: true, faceDown: false },
  { key: 'architech', group: 'decks', label: 'architech', src: invaderArt.backs.architech, x: 760, y: BACK_ROW, width: 72, stack: 4 },
  { key: 'mutation', group: 'decks', label: 'mutation', src: invaderArt.backs.mutation, x: 880, y: BACK_ROW, width: 72, stack: 4 },
  { key: 'common', group: 'common', label: 'common', src: cardFace('SC-087P-EN') ?? '', x: 980, y: BACK_ROW, width: 72, stack: 1 },
  { key: 'invade', group: 'patches', label: 'invade', src: invaderArt.cards.invade, x: 110, y: FRONT_ROW, width: 72, stack: 3 },
  { key: 'over-corruption', group: 'patches', label: 'overCorruption', src: invaderArt.cards.overCorruption, x: 230, y: FRONT_ROW, width: 72, stack: 3 },
  { key: 'active', group: 'deconstructors', label: 'active', src: invaderArt.cards.deconstructor, x: 420, y: FRONT_ROW, width: 94, stack: 1, hot: true, from: 1 },
  { key: 'down-1', group: 'deconstructors', label: 'down', src: invaderArt.backs.invader, x: 540, y: FRONT_ROW, width: 86, stack: 1, hot: true, from: 2 },
  { key: 'down-2', group: 'deconstructors', label: 'down', src: invaderArt.backs.invader, x: 660, y: FRONT_ROW, width: 86, stack: 1, hot: true, from: 3 },
];

/** The two squads the lines join, left then right: each character's left edge, top edge and height in the scene's units. */
export const SQUAD_CAST = [
  { id: 'kodama', x: -24, y: 1800, height: 220 },
  { id: 'moka', x: 92, y: 1780, height: 240 },
  { id: 'calamity', x: 230, y: 1770, height: 250 },
  { id: 'bliztron', x: 800, y: 1810, height: 210 },
  { id: 'tonk0r', x: 918, y: 1780, height: 240 },
  { id: 'scrapper', x: 1012, y: 1790, height: 230 },
].map(({ id, ...place }) => ({ ...place, character: characterById(id) }));

/** The patch sent across the lines. */
export const SQUAD_PATCH = allPrograms.find((program) => program.cardId === 'SC-053P-EN')?.art ?? null;

/** In the scene's units; specimen-webs.svg draws a web round each, so none can move without it. */
export const SPECIMEN_GROWTHS: { art: InvaderProgramArt; x: number; y: number; size: number; wideOnly?: boolean }[] = [
  { art: 'rampant', x: 31, y: 3781, size: 158 },
  { art: 'coagulated', x: 320, y: 3670, size: 180 },
  { art: 'malignance', x: 922, y: 3612, size: 116 },
  { art: 'tethers', x: 810, y: 3270, size: 160 },
  { art: 'sudden', x: 1036, y: 3526, size: 147 },
  { art: 'fulmination', x: 483, y: 3623, size: 154 },
  { art: 'dissolve', x: 913, y: 3903, size: 134, wideOnly: true },
  { art: 'rampant', x: 108, y: 3912, size: 125 },
  { art: 'coagulated', x: 702, y: 3722, size: 157, wideOnly: true },
];
