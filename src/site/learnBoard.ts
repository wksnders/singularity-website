// A board for each step of the tutorial, by the step's key; `ties` shows while the tie rollover is open. Each stands alone (together they are not one game), and every card on them comes from the two starter decks.

import { characterById, programBySlug } from '@/data/universe';
import { starterDecks } from '@/data/starterStacks';
import type { Art, Character, Program } from '@/data/types';

export type TagKey =
  | 'character'
  | 'theirStack'
  | 'goesFirst'
  | 'tie'
  | 'nextReveal'
  | 'target'
  | 'reaction'
  | 'faceDown'
  | 'faceUp'
  | 'ambush'
  | 'suspended'
  | 'pay'
  | 'cycled'
  | 'readied'
  | 'unattach'
  | 'fallsIn';

export interface Slot {
  character: Character;
  program: Program;
  up: boolean;
  stackUp: boolean;
  lit?: boolean;
  stackLit?: boolean;
  tag?: TagKey;
  stackTag?: TagKey;
  suspended?: boolean;
  gone?: boolean;
  stackGone?: boolean;
  patch?: Program;
  /** A program just cycled to the bottom of the stack. */
  under?: Program;
  damage?: number;
}

export interface RamToken {
  spent: boolean;
  glow: boolean;
}

export interface Board {
  p1: Slot[];
  p2: Slot[];
  ram1: RamToken[];
  ram2: RamToken[];

  battery: boolean;
  batteryLit?: boolean;
  virtualRam?: boolean;
  priority?: boolean;
  lit: { ram1?: boolean; ram2?: boolean; priority?: boolean; center?: boolean; zone1?: boolean; zone2?: boolean };

  focus: boolean;
  zones?: boolean;
  crashed1: Art[];
  crashed2: Art[];
  center?: Program;
  winner?: boolean;
}

/* Each player's five stacks, left to right as drawn on the board. */
const P1_ORDER = ['kagemusha', 'shiho-zenji', 'shred', 'toshiro', 'satellite-137'];
const P2_ORDER = ['onibaba', 'scrapper', 'tonk0r', 'overtoad', 'zaximus-defender'];

function deckStacks(deckId: string, order: string[]) {
  const deck = starterDecks.find((d) => d.id === deckId);
  return order.map((characterId) => {
    const stack = deck?.stacks.find((s) => s.characterId === characterId);
    const character = characterById(characterId);
    const programs = (stack?.programSlugs ?? []).map((slug) => programBySlug(slug));
    if (!character || programs.some((p) => !p)) throw new Error(`learn board: starter card missing for ${characterId}`);
    return { character, programs: programs as Program[] };
  });
}

const P1 = deckStacks('blaze-of-shadow', P1_ORDER);
const P2 = deckStacks('metal-reign', P2_ORDER);

type DeckStackCards = ReturnType<typeof deckStacks>;

/** A program by slug from one character's starter stack; throws if that stack doesn't hold it, so a reordered or edited stack can't swap in another card. */
function stackCard(stacks: DeckStackCards, characterId: string, slug: string): Program {
  const card = stacks.find((s) => s.character.id === characterId)?.programs.find((p) => p.slug === slug);
  if (!card) throw new Error(`learn board: ${slug} is not in ${characterId}'s starter stack`);
  return card;
}

const SCARIFICATION = stackCard(P1, 'shred', 'scarification');
const MAUL = stackCard(P1, 'shred', 'maul');
const SENSU = stackCard(P1, 'satellite-137', 'sensu-of-dusk');
const ORA_ORA = stackCard(P2, 'overtoad', 'ora-ora');
const DECODE = stackCard(P2, 'overtoad', 'decode');
const IRRITANT = stackCard(P1, 'shred', 'irritant-scratch');

const ram = (n: number, spent = 0, glow = false): RamToken[] => Array.from({ length: n }, (_, i) => ({ spent: i < spent, glow }));

function fresh(): Board {
  const slot = (s: { character: Character; programs: Program[] }): Slot => ({
    character: s.character,
    program: s.programs[0],
    up: false,
    stackUp: false,
  });
  return { p1: P1.map(slot), p2: P2.map(slot), ram1: [], ram2: [], battery: false, lit: {}, focus: false, crashed1: [], crashed2: [] };
}

function revealed(): Board {
  const b = fresh();
  for (const i of [1, 2, 3]) {
    b.p1[i].up = b.p2[i].up = true;
    b.p1[i].stackUp = b.p2[i].stackUp = true;
  }
  b.battery = true;
  return b;
}

function mid(): Board {
  const b = revealed();
  b.ram1 = ram(4);
  b.ram2 = ram(3);
  return b;
}

function swapped(): Board {
  const b = mid();
  b.p1[3].up = false;
  b.p1[4].up = b.p1[4].stackUp = true;
  return b;
}

const focus = (b: Board): Board => ((b.focus = true), b);

const BOARDS: Record<string, () => Board> = {
  setup: () => {
    const b = focus(fresh());
    b.p1[2].lit = b.p1[2].stackLit = true;
    b.p1[2].tag = 'character';
    b.p1[2].stackTag = 'theirStack';
    return b;
  },
  lowest: () => {
    const b = focus(fresh());
    b.p1[1].up = b.p1[1].lit = true;
    b.p2[3].up = b.p2[3].lit = true;
    b.p1[1].tag = 'goesFirst';
    b.priority = b.lit.priority = true;
    b.battery = b.batteryLit = true;
    return b;
  },
  ties: () => {
    const b = focus(fresh());
    b.p1[2].up = b.p1[2].lit = true;
    b.p2[1].up = b.p2[1].lit = true;
    b.p1[2].tag = b.p2[1].tag = 'tie';
    b.p1[3].lit = b.p2[0].lit = true;
    b.p1[3].tag = b.p2[0].tag = 'nextReveal';
    return b;
  },
  stacks: () => {
    const b = focus(revealed());
    for (const i of [1, 2, 3]) b.p1[i].lit = b.p1[i].stackLit = b.p2[i].lit = b.p2[i].stackLit = true;
    return b;
  },
  ready: () => {
    const b = focus(revealed());
    b.ram1 = ram(3, 0, true);
    b.lit.ram1 = true;
    return b;
  },
  init: () => {
    const b = focus(mid());
    b.ram1 = ram(3);
    for (const i of [1, 2, 3]) b.p1[i].lit = true;
    return b;
  },
  activate: () => {
    const b = focus(mid());
    b.ram1 = ram(4, 1);
    b.p1[2].lit = true;
    b.p1[2].program = SCARIFICATION;
    b.center = IRRITANT;
    b.lit.center = true;
    b.p2[3].lit = true;
    b.p2[3].tag = 'target';
    return b;
  },
  patchfx: () => {
    const b = focus(mid());
    b.p1[2].lit = true;
    b.p1[2].program = MAUL;
    b.p1[2].patch = SCARIFICATION;
    b.p1[2].tag = 'reaction';
    return b;
  },
  swap1: () => {
    const b = focus(mid());
    b.p1[3].up = false;
    b.p1[3].lit = true;
    b.p1[3].tag = 'faceDown';
    return b;
  },
  swap2: () => {
    const b = focus(swapped());
    b.p1[4].lit = b.p1[4].stackLit = true;
    b.p1[4].tag = 'faceUp';
    return b;
  },
  swap3: () => {
    const b = focus(swapped());
    b.p1[4].lit = true;
    b.p1[4].tag = 'ambush';
    return b;
  },
  swap4: () => {
    const b = focus(swapped());
    b.p1[4].lit = b.p1[4].suspended = true;
    b.p1[4].tag = 'suspended';
    return b;
  },
  reset1: () => {
    const b = focus(swapped());
    b.p1[4].suspended = b.p1[4].stackLit = true;
    b.p1[4].stackTag = 'pay';
    b.ram1 = ram(4, 2);
    b.lit.ram1 = true;
    return b;
  },
  reset2: () => {
    const b = focus(swapped());
    b.p1[4].suspended = b.p1[4].stackLit = true;
    b.p1[4].under = b.p1[4].program;
    b.p1[4].program = SENSU;
    b.p1[4].stackTag = 'cycled';
    b.ram1 = ram(4, 2);
    return b;
  },
  reset3: () => {
    const b = focus(swapped());
    b.p1[4].lit = true;
    b.p1[4].program = SENSU;
    b.p1[4].tag = 'readied';
    b.ram1 = ram(4, 2);
    return b;
  },
  battery: () => {
    const b = focus(mid());
    b.batteryLit = b.virtualRam = true;
    return b;
  },
  rready: () => {
    const b = focus(swapped());
    b.p1[4].lit = true;
    b.p1[4].tag = 'readied';
    b.ram1 = ram(4, 3);
    return b;
  },
  rupdate: () => {
    const b = focus(swapped());
    for (const i of [1, 2, 4]) b.p1[i].lit = true;
    b.ram1 = ram(4, 3);
    return b;
  },
  rram: () => {
    const b = focus(swapped());
    b.ram1 = ram(4, 4);
    b.lit.ram1 = true;
    return b;
  },
  crash1: () => {
    const b = focus(mid());
    b.zones = true;
    const s = b.p2[3];
    s.lit = true;
    s.damage = 13;
    s.patch = ORA_ORA;
    s.program = DECODE;
    s.tag = 'unattach';
    return b;
  },
  crash2: () => {
    const b = focus(mid());
    b.zones = true;
    b.p2[3].program = DECODE;
    b.p2[3].gone = b.p2[3].stackLit = true;
    b.crashed2 = [P2[3].character.sceneArt];
    b.lit.zone2 = true;
    return b;
  },
  crash3: () => {
    const b = focus(mid());
    b.zones = true;
    b.p2[3].gone = b.p2[3].stackGone = true;
    b.crashed2 = [P2[3].character.sceneArt, DECODE.art];
    b.lit.zone2 = true;
    return b;
  },
  crash4: () => {
    const b = focus(mid());
    b.zones = true;
    b.p2[3].gone = b.p2[3].stackGone = true;
    b.crashed2 = [P2[3].character.sceneArt, DECODE.art];
    const s = b.p2[4];
    s.up = s.stackUp = s.lit = s.stackLit = true;
    s.tag = 'fallsIn';
    return b;
  },
  win: () => {
    const b = revealed();
    b.zones = true;
    b.battery = false;
    for (const i of [1, 2]) b.p1[i].gone = b.p1[i].stackGone = true;
    for (const i of [1, 2, 3]) b.p2[i].gone = b.p2[i].stackGone = true;
    for (const i of [0, 4]) b.p1[i].up = b.p1[i].stackUp = b.p2[i].up = b.p2[i].stackUp = true;
    b.crashed1 = [P1[1].character.sceneArt, P1[2].character.sceneArt];
    b.crashed2 = [P2[3].character.sceneArt, P2[2].character.sceneArt, P2[1].character.sceneArt];
    b.lit.zone2 = true;
    b.winner = true;
    return b;
  },
};

/** Steps that show a printed number (health or cost) over the art; every other step shows the art alone. */
export const NUMBERS: Record<string, 'health' | 'cost'> = {
  lowest: 'health',
  ties: 'health',
  crash1: 'health',
  activate: 'cost',
  reset1: 'cost',
};

export function boardFor(key: string): Board {
  if (import.meta.env.DEV && !BOARDS[key]) throw new Error(`learn board: no board for step "${key}"`);
  return (BOARDS[key] ?? revealed)();
}
