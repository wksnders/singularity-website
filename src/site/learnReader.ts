// The three cards How to read a card is about, and where each part is on its face.

import type { GemDot } from '@/components/atoms/CostGem.vue';
import { factions } from '@/data/universe';
import { cardBySlug } from '@/site/cards';
import type { CardRow } from '@/site/cards';

/** The printed face these outlines were measured on, in px. */
export const FACE = { width: 840, height: 1173 };

export type PartId = 'name' | 'brands' | 'health' | 'ability' | 'cost' | 'effect' | 'brand' | 'command' | 'patch';
/** What a part opens: Command and Patch are one line of the card, so they share the `type` words. */
export type PartSlot = Exclude<PartId, 'command' | 'patch'> | 'type';

export interface CardPart {
  id: PartId;
  slot: PartSlot;
  /** Where its line ends, on the face. */
  at: [number, number];
  outline: string;
}

export interface ReadCard {
  row: CardRow;
  parts: CardPart[];
  brandSlot: PartSlot;
  /** Its brand marks, ringed in their faction's colour. */
  rings: { outline: string; color: string }[];
  /** The dots printed round its cost, and where each one is. */
  dots: { dot: GemDot; at: [number, number] }[];
}

export const slotOf = (id: PartId): PartSlot => (id === 'command' || id === 'patch' ? 'type' : id);

const disc = (x: number, y: number, r: number) => `M${x} ${y - r}A${r} ${r} 0 1 1 ${x - 0.1} ${y - r}Z`;
/** A stretch of the name banner down a character's left edge. */
const plate = (y0: number, y1: number) =>
  `M52 ${y0}H120Q136 ${y0} 136 ${y0 + 16}V${y1 - 16}Q136 ${y1} 120 ${y1}H52Q36 ${y1} 36 ${y1 - 16}V${y0 + 16}Q36 ${y0} 52 ${y0}Z`;

export const FACE_OUTLINE =
  'M38.6 0H801.4A38.6 38.6 0 0 1 840 38.6V1134.4A38.6 38.6 0 0 1 801.4 1173H38.6A38.6 38.6 0 0 1 0 1134.4V38.6A38.6 38.6 0 0 1 38.6 0Z';
const COST_OUTLINE = 'M100 8 192 100 100 192 8 100Z';

function part(id: PartId, at: [number, number], outline: string): CardPart {
  return { id, slot: slotOf(id), at, outline };
}

function rowOf(slug: string): CardRow {
  const row = cardBySlug(slug);
  if (!row) throw new Error(`[learn reader] no card "${slug}"`);
  return row;
}

const colorOf = (row: CardRow): string => factions.find((f) => f.id === row.factionIds[0])?.colorText ?? 'currentColor';

function read(slug: string, brandSlot: PartSlot, parts: CardPart[], marks: string[], dots: ReadCard['dots'] = []): ReadCard {
  const row = rowOf(slug);
  return { row, parts, brandSlot, rings: marks.map((outline) => ({ outline, color: colorOf(row) })), dots };
}

const COMMAND_BRAND = disc(748, 885, 82);
const PATCH_BRAND = disc(748, 998, 82);

/* Every number here was read off that card's own printed face, so changing a card means measuring its replacement. The damage rollover's example in learn-play.json is about this character and this command. */
export const readCharacter = (): ReadCard =>
  read(
    'tonk0r',
    'brands',
    [
      part('name', [36, 126], plate(24, 228)),
      part('brands', [36, 335], plate(238, 432)),
      part('health', [657, 829], disc(728, 900, 100)),
      part('ability', [24, 993], 'M24 886H610V1004H716V1094H24Z'),
    ],
    [disc(85, 288, 46), disc(85, 383, 46)],
  );

/** The middle of the command's type line, down the face. */
export const TYPE_LINE_Y = 926;

export const readCommand = (): ReadCard =>
  read(
    'break-beats',
    'brand',
    [
      part('cost', [8, 100], COST_OUTLINE),
      part('brand', [690, 827], COMMAND_BRAND),
      part('command', [26, TYPE_LINE_Y], 'M26 900H206V953H26Z'),
      part('effect', [26, 1005], 'M26 955H512V1056H26Z'),
    ],
    [COMMAND_BRAND],
  );

export const readPatch = (): ReadCard =>
  read(
    'mechanize',
    'brand',
    [
      part('cost', [8, 100], COST_OUTLINE),
      part('effect', [190, 214], 'M190 138H786V290H190Z'),
      part('brand', [690, 947], PATCH_BRAND),
      part('patch', [26, 1038], 'M26 1010H232V1066H26Z'),
    ],
    [PATCH_BRAND],
    [
      { dot: 't', at: [100, 43] },
      { dot: 'l', at: [43, 100] },
      { dot: 'r', at: [156, 100] },
      { dot: 'b', at: [100, 156] },
    ],
  );
