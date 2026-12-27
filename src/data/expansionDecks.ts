/* Kept apart from `starterDecks`, which Learn and Home's sample game read as the box's own decks. */
import { assertDecks, starterDecks } from '@/data/starterStacks';
import type { StackSeed, StarterDeck } from '@/data/starterStacks';

export interface ExpansionDeck extends StarterDeck {
  /** Each expansion is one brand's. */
  brandId: string;
  /** One different Scroll for each Archivist, none of them in a stack. */
  library?: string[];
}

export type PrebuiltDeck = StarterDeck | ExpansionDeck;

export const isExpansionDeck = (deck: PrebuiltDeck): deck is ExpansionDeck => 'brandId' in deck;

/** A deck's seats as suggested active and inactive: the book lists one inactive, three active, one inactive; an expansion's list puts its three active first. */
export function squadOf<T>(deck: PrebuiltDeck, seats: T[]): { active: T[]; inactive: T[] } {
  if (isExpansionDeck(deck)) return { active: seats.slice(0, 3), inactive: seats.slice(3) };
  return { active: seats.slice(1, 4), inactive: [seats[0], seats[4]] };
}

export const expansionDecks: ExpansionDeck[] = [
  {
    id: 'endless-library',
    name: 'Endless Library',
    kind: 'starter',
    factionId: 'celestial-shogunate',
    brandId: 'forbidden-archives',
    source: 'Forbidden Archives',
    stacks: [
      { characterId: 'piiko', programSlugs: ['f0x-totem', 'dissolution-kana', 'shorthand-rec0rd'] },
      { characterId: 'ral-kaid', programSlugs: ['revisionists-stroke', 'stroke-of-midnight', 'inkstone'] },
      { characterId: 'gargaunaut-prime', programSlugs: ['pass-the-plate-mate', 'gilded-cryptek', 'stroke-of-genius'] },
      { characterId: 'ri-se', programSlugs: ['engravers-mark', 'agile-stroke', 'crackling-stroke'] },
      { characterId: 'toshiro', programSlugs: ['bamboo-splitter', 'jab', 'softcopy-scroll'] },
    ],
    library: ['the-ironclad-chronicle', 'codex-of-the-lost', 'rec0rd-totem', 'tale-of-flowing-water'],
  },
  {
    id: 'breakroom-brawl',
    name: 'Breakroom Brawl',
    kind: 'starter',
    factionId: 'monarchy-of-boom',
    brandId: 'mega-byte',
    source: 'Mega Byte',
    stacks: [
      { characterId: 'sansho', programSlugs: ['lunch-break', 'twisted-tacos', '3x3x3-burger'] },
      { characterId: 'ritz', programSlugs: ['shoyu-rom-in', 'uba-stew', 'iron-stomach'] },
      { characterId: 'twisted-6', programSlugs: ['irritant-scratch', 's-p-4-4-m', 'counter-chomp'] },
      { characterId: 'hungry-and-hounds', programSlugs: ['last-byte', 'hunt-the-weak', 'wall-hacks'] },
      { characterId: 'burger-808', programSlugs: ['syntactic-sugar', 'regurgitation', 'second-helping'] },
    ],
  },
  {
    id: 'wrath-of-the-undying',
    name: 'Wrath of the Undying',
    kind: 'starter',
    factionId: 'hana-mori',
    brandId: 'de-crypt',
    source: 'De-Crypt',
    stacks: [
      { characterId: 'voss', programSlugs: ['necrotic-implement', 'derelict-countermeasure', 'virus-injection'] },
      { characterId: 'he4p', programSlugs: ['insta-mesh', 'essence-drain', 'memory-failure'] },
      { characterId: 'bronwyn', programSlugs: ['bit-shift', 'corroded-stim-module', 'decrepit-amulet'] },
      { characterId: 'o-mori', programSlugs: ['shisha-sosei', 'deadly-transmission', 'charons-gate'] },
      { characterId: 'yvelette', programSlugs: ['caustic-tincture', 'back-from-the-brink', 'hyperwave'] },
    ],
  },
  {
    id: 'a-dance-to-remember',
    name: 'A Dance to Remember',
    kind: 'starter',
    factionId: 'subnet-86',
    brandId: 'masquerade',
    source: 'Masquerade',
    stacks: [
      { characterId: 'mastermind', programSlugs: ['mask-of-endless-revelry', 'end-process', 'danse-macabre'] },
      { characterId: 'que3n', programSlugs: ['mask-of-the-demon-machine', 'grand-ball', 'drifting-shadows'] },
      { characterId: 'the-host', programSlugs: ['mask-of-broken-cephalons', 'mask-of-the-silent-name', 'mirror-drive'] },
      { characterId: 'broker', programSlugs: ['mask-of-tabula-rasa', 'mask-of-selectas-purge', 'tempting-invitation'] },
      { characterId: 'white-noise', programSlugs: ['blank-mask', 'rotation-13', 'stone-hands'] },
    ],
  },
];
assertDecks(expansionDecks);

export const prebuiltDecks: PrebuiltDeck[] = [...starterDecks, ...expansionDecks];

/** A character's prebuilt stacks. The first is the one their page opens with, so the book's come before an expansion's. */
export function seedsFor(characterId: string): StackSeed[] {
  return prebuiltDecks.flatMap((deck) =>
    deck.stacks
      .filter((stack) => stack.characterId === characterId)
      .map((stack) => ({
        ...stack,
        deckId: deck.id,
        deckName: deck.name,
        kind: deck.kind,
        source: deck.source,
        brandId: isExpansionDeck(deck) ? deck.brandId : undefined,
      })),
  );
}
