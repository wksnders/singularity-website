import { prebuiltDecks } from '@/data/expansionDecks';
import { programBySlug } from '@/data/universe';

export interface DeckPicture {
  /** The program whose art it is. */
  slug: string;
  /** Where the art sits in the program's 840 × 1144 picture, in px from its left and top. Measure it again if the art changes. */
  box: [left: number, top: number, right: number, bottom: number];
}

export const deckArt: Record<string, DeckPicture | undefined> = {
  'blaze-of-shadow': { slug: 'shadow-strike', box: [95, 305, 745, 881] },
  'blade-and-bastion': { slug: 'oni-shift', box: [110, 235, 731, 909] },
  'rune-of-the-stars': { slug: 'skeleton-key', box: [109, 294, 731, 852] },
  'metal-reign': { slug: 'mechanize', box: [100, 266, 730, 878] },
  'block-party': { slug: 'disco-hand-grenade', box: [142, 258, 707, 845] },
  'no-no-hit-me': { slug: 'crisis-engine', box: [102, 265, 732, 879] },
  'terras-anchor': { slug: 'f0x-totem', box: [95, 289, 745, 854] },
  'twisted-totems': { slug: 'cascading-illumination', box: [109, 199, 732, 892] },
  'frostflower-toxins': { slug: 'polar-flip', box: [90, 303, 745, 840] },
  'terminus-complex': { slug: 'holo-kingdom', box: [144, 309, 695, 860] },
  'lazer-tag': { slug: 'feedback-matrix', box: [96, 250, 746, 896] },
  'catalytic-control': { slug: 'tooth-and-claw', box: [107, 209, 731, 935] },
  'endless-library': { slug: 'engravers-mark', box: [102, 217, 778, 928] },
  'breakroom-brawl': { slug: '3x3x3-burger', box: [96, 269, 745, 806] },
  'wrath-of-the-undying': { slug: 'charons-gate', box: [95, 290, 747, 908] },
  'a-dance-to-remember': { slug: 'mask-of-endless-revelry', box: [150, 273, 697, 871] },
};

if (import.meta.env.DEV) {
  for (const { id } of prebuiltDecks) {
    if (!programBySlug(deckArt[id]?.slug ?? '')?.art.src) console.warn(`[deckArt] "${id}" has no picture.`);
  }
}
