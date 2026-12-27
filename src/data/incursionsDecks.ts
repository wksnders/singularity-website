/* The co-op version of the box's four decks: only the seats that change, keyed by the character printed there, each as it stands once swapped. */
import { assertDecks, starterDecks } from '@/data/starterStacks';
import type { DeckStack } from '@/data/starterStacks';

export const incursionsSwaps: Record<string, Record<string, DeckStack>> = {
  'blaze-of-shadow': {
    'satellite-137': { characterId: 'iro', programSlugs: ['nightshade-needles', 'spirit-flask', 'echoing-hymn'] },
  },
  'metal-reign': {
    overtoad: { characterId: 'overtoad', programSlugs: ['combo-breaker', 'decode', 'monarchys-rumble'] },
  },
  'terras-anchor': {
    'dugu-squad': { characterId: 'dugu-squad', programSlugs: ['glitch-pact', 'lotus-hex', 'witch-dust'] },
    'j-kuma': { characterId: 'j-kuma', programSlugs: ['winds-of-purity', 'silt-of-the-swamp', 'sunlight-of-the-savanna'] },
  },
  'terminus-complex': {
    naix: { characterId: 'naix', programSlugs: ['systems-analysis', 'channel-raw', 'rotation-13'] },
    'tori-daiyu': { characterId: 'tori-daiyu', programSlugs: ['data-tunnel', 'backhand', 'internal-combustion'] },
  },
};

export const coopStack = (deckId: string, printed: DeckStack): DeckStack =>
  incursionsSwaps[deckId]?.[printed.characterId] ?? printed;

function assertSwaps(): void {
  if (import.meta.env.PROD) return;
  for (const [deckId, seats] of Object.entries(incursionsSwaps)) {
    const deck = starterDecks.find(({ id }) => id === deckId);
    if (!deck) {
      console.warn(`[incursionsDecks] no deck "${deckId}".`);
      continue;
    }
    for (const seat of Object.keys(seats)) {
      if (!deck.stacks.some(({ characterId }) => characterId === seat)) console.warn(`[incursionsDecks] ${deckId}: no "${seat}" in the printed deck.`);
    }
    assertDecks([{ ...deck, stacks: deck.stacks.map((stack) => coopStack(deckId, stack)) }]);
  }
}
assertSwaps();
