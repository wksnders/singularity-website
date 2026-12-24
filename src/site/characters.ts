import { computed, shallowRef } from 'vue';
import { t } from '@/content';
import { characters, factions, factionsOf } from '@/data/universe';
import type { Character } from '@/data/types';
import type { FilterOption } from '@/site/filters';

export const factionTags = (character: Character): { label: string; color: string | null }[] =>
  character.factionIds === 'any'
    ? [{ label: t('universe.anyFaction'), color: null }]
    : factionsOf(character).map((f) => ({ label: f.name, color: f.color }));

/** The ids are what `matchesFactionFilter` reads: each faction's, then `'universal'`. */
export const characterFactionOptions = (universalLabel: string): FilterOption[] => [
  ...factions.map((f) => ({ id: f.id, label: f.name, color: f.color, showDot: true })),
  { id: 'universal', label: universalLabel, showDot: true, color: null },
];

const DAY_MS = 86_400_000;

/** Local date parts in Date.UTC give a whole day number, the same for everyone on that date. */
function characterOn(date: Date): Character {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
  const n = characters.length;
  return characters[((day % n) + n) % n];
}

const featured = shallowRef(characterOn(new Date()));

export const today = computed(() => featured.value);

export function refreshToday(): void {
  featured.value = characterOn(new Date());
}

const WIDE_FOCAL_Y = 0.16;

export const wideFocal = (character: Character) => ({ x: 0.5, y: character.wideFocalY ?? WIDE_FOCAL_Y });
