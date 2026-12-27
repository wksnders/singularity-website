import type { Faction } from '@/data/types';
import { patternImage } from '@/site/patterns';

/* The middle of one shape in each texture (a sun over a fan, a target, rings, a spiral), both numbers as shares of the texture's width. */
const MOTIF: Record<string, [x: number, y: number] | undefined> = {
  'celestial-shogunate': [0.217, 0.15],
  'monarchy-of-boom': [0.18, 0.206],
  'hana-mori': [0.554, 0.287],
  'subnet-86': [0.543, 0.136],
};

/** With the texture drawn W wide, its shape sits `--motif-x` × W across and `--motif-y` × W down. */
export function factionInks({ id, color, colorText }: Faction) {
  const [x, y] = MOTIF[id] ?? [0.5, 0.5];
  return {
    '--faction': color,
    '--faction-text': colorText,
    '--faction-texture': patternImage(`${id}-texture`),
    '--motif-x': x,
    '--motif-y': y,
  };
}
