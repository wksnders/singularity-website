<script setup lang="ts">
import { computed, ref } from 'vue';
import BrandMark from '@/components/atoms/BrandMark.vue';
import CardImage from '@/components/atoms/CardImage.vue';
import ChamferPlate from '@/components/atoms/ChamferPlate.vue';
import DeckArt from '@/components/atoms/DeckArt.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import { UNDER_48EM } from '@/composables/useMediaQuery';
import { t } from '@/content';
import { isExpansionDeck, squadOf } from '@/data/expansionDecks';
import type { PrebuiltDeck } from '@/data/expansionDecks';
import { coopStack, incursionsSwaps } from '@/data/incursionsDecks';
import type { DeckStack } from '@/data/starterStacks';
import { brandById, characterById, factionById, programBySlug } from '@/data/universe';
import { factionInks } from '@/site/factionInks';
import { ruleBlock } from '@/site/learnPlay';

const props = defineProps<{ deck: PrebuiltDeck }>();
const emit = defineEmits<{ open: [slug: string]; adapt: [adapted: boolean] }>();

const CARD_SIZES = `${UNDER_48EM} 104px, 180px`;
const ART_SIZES = `${UNDER_48EM} 180px, 480px`;

const expansion = computed(() => (isExpansionDeck(props.deck) ? brandById(props.deck.brandId) : null));
const faction = computed(() => factionById(props.deck.factionId)!);

const adapts = computed(() => props.deck.id in incursionsSwaps);
const adapted = ref(false);
function adapt(): void {
  adapted.value = !adapted.value;
  emit('adapt', adapted.value);
}

/* Words that can be wider than a seat, with a soft hyphen where they may break; a screen reader gets the whole name instead. */
const BREAKS = [
  ['Countermeasure', 'Counter\u00ADmeasure'],
  ['Cryptographic', 'Crypto\u00ADgraphic'],
  ['Hypothetical', 'Hypo\u00ADthetical'],
  ['Regurgitation', 'Regurgi\u00ADtation'],
  ['Scarification', 'Scarifi\u00ADcation'],
  ['Transmission', 'Trans\u00ADmission'],
];
function hyphenated(name: string) {
  const found = BREAKS.find(([word]) => name.includes(word));
  if (!found) return null;
  const [before, after] = name.split(found[0]);
  return { before, word: found[1], after };
}

const programOf = (slug: string) => {
  const program = programBySlug(slug)!;
  return { program, brand: brandById(program.brandId), broken: hyphenated(program.name) };
};

const seat = (printed: DeckStack) => {
  const shown = adapted.value ? coopStack(props.deck.id, printed) : printed;
  return {
    character: characterById(shown.characterId)!,
    isNew: shown.characterId !== printed.characterId,
    programs: shown.programSlugs.map((slug) => ({ ...programOf(slug), isNew: !printed.programSlugs.includes(slug) })),
  };
};

const groups = computed(() => {
  const { active, inactive } = squadOf(props.deck, props.deck.stacks.map(seat));
  return [
    { key: 'active', seats: active },
    { key: 'inactive', seats: inactive },
  ];
});

const scrolls = computed(() => (isExpansionDeck(props.deck) ? (props.deck.library ?? []).map(programOf) : []));
const libraryRule = computed(() => ruleBlock('archivist-and-library', 0)?.text ?? '');
</script>

<template>
  <ChamferPlate
    as="article"
    :tabbed="false"
    sheen
    class="c-deck-sheet"
    :class="{ 'c-deck-sheet--expansion': expansion }"
    :style="factionInks(faction)"
  >
    <header class="c-deck-sheet__head">
      <DeckArt :deck-id="deck.id" class="c-deck-sheet__art" :sizes="ART_SIZES" />
      <div class="c-deck-sheet__words">
        <h3 class="c-deck-sheet__name">{{ deck.name }}</h3>
        <MonoLabel class="c-deck-sheet__kind"
          >{{ t(`deckBuilding.decks.${deck.kind}`) }}<template v-if="expansion"> · {{ t('deckBuilding.decks.expansion', { name: expansion.name }) }}</template
          ><span v-if="adapted" class="c-deck-sheet__adapted"> · {{ t('deckBuilding.decks.adapted') }}</span></MonoLabel
        >
        <p v-if="expansion" class="c-deck-sheet__tag">{{ t(`deckBuilding.decks.tag.${deck.id}`) }}</p>
        <p class="c-deck-sheet__text">{{ t(`deckBuilding.decks.d.${deck.id}`) }}</p>
      </div>
      <UiButton v-if="adapts" class="c-deck-sheet__coop" @click="adapt">{{ t(`deckBuilding.decks.${adapted ? 'printed' : 'coop'}`) }}</UiButton>
    </header>

    <div class="c-deck-sheet__squad">
      <section v-for="group in groups" :key="group.key" class="c-deck-sheet__group" :class="`c-deck-sheet__group--${group.key}`">
        <h4 class="c-deck-sheet__role">{{ t(`deckBuilding.decks.${group.key}`) }}</h4>
        <ul class="c-deck-sheet__seats">
          <li v-for="{ character, programs, isNew } in group.seats" :key="character.id" class="c-deck-sheet__seat">
            <button
              type="button"
              class="c-deck-sheet__card"
              :aria-label="`${t('character.enlarge')}: ${character.name}`"
              @click="emit('open', character.id)"
            >
              <CardImage :art="character.cardArt" :placeholder="character.name" :sizes="CARD_SIZES" />
            </button>
            <div class="c-deck-sheet__stack">
              <h5 class="c-deck-sheet__character" :class="{ 'is-new': isNew }"
                >{{ character.name }}<span v-if="isNew" class="l-sr-only">, {{ t('deckBuilding.decks.swappedIn') }}</span></h5
              >
              <ol class="c-deck-sheet__programs">
                <li v-for="({ program, brand, broken, isNew: isNewProgram }, n) in programs" :key="program.slug">
                  <button type="button" class="c-deck-sheet__program" :class="{ 'is-new': isNewProgram }" @click="emit('open', program.slug)">
                    <BrandMark :icon="brand?.icon" :name="brand?.name ?? ''" :size="22" labelled />
                    <span class="c-deck-sheet__slot">{{ n + 1 }}</span>
                    <span class="c-deck-sheet__program-name"
                      ><template v-if="broken"><span aria-hidden="true">{{ broken.before }}<span class="c-deck-sheet__long">{{ broken.word }}</span>{{ broken.after }}</span><span class="l-sr-only">{{ program.name }}</span></template
                      ><template v-else>{{ program.name }}</template
                      ><span v-if="isNewProgram" class="l-sr-only">, {{ t('deckBuilding.decks.swappedIn') }}</span></span
                    >
                  </button>
                </li>
              </ol>
            </div>
          </li>
        </ul>
      </section>
    </div>

    <section v-if="scrolls.length" class="c-deck-sheet__library">
      <h4 class="c-deck-sheet__role">{{ t('deckBuilding.decks.library') }}</h4>
      <p class="c-deck-sheet__library-rule">{{ libraryRule }}</p>
      <ul class="c-deck-sheet__scrolls">
        <li v-for="{ program, brand } in scrolls" :key="program.slug">
          <button type="button" class="c-deck-sheet__program" @click="emit('open', program.slug)">
            <BrandMark :icon="brand?.icon" :name="brand?.name ?? ''" :size="22" labelled />
            <span class="c-deck-sheet__program-name">{{ program.name }}</span>
          </button>
        </li>
      </ul>
    </section>
  </ChamferPlate>
</template>

<style>
.c-deck-sheet {
  --learn-common: var(--faction-texture);
  --plate-edge: color-mix(in srgb, var(--faction) 60%, transparent);

  padding: clamp(1.25rem, 2.6vw, 2rem);
}

.c-deck-sheet > .c-plate__texture {
  background: var(--faction);
  opacity: 0.12;
}

/* Head, squad and Library share five columns, so the words line up with the first three seats and the art with the last two. */
.c-deck-sheet__head,
.c-deck-sheet__squad,
.c-deck-sheet__library {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  column-gap: var(--space-4);
}

.c-deck-sheet__head {
  grid-template-rows: auto 1fr;
}

.c-deck-sheet__words {
  grid-row: 1 / -1;
  grid-column: 1 / span 3;
}

.c-deck-sheet__art {
  grid-row: 1;
  grid-column: 4 / -1;
  justify-self: center;
  width: min(100%, 17rem * var(--shape));
  margin-top: -8rem;
}

.c-deck-sheet__name {
  font-family: var(--font-faction);
  font-size: clamp(1.5rem, 3vw, 2.125rem);
  font-weight: 400;
  line-height: 1.1;
  color: var(--faction-text);
}

.c-deck-sheet__kind {
  margin-top: var(--space-2);
}

.c-deck-sheet__tag {
  margin-top: var(--space-4);
  font-size: var(--size-body-xl);
  font-weight: 600;
  line-height: 1.35;
  color: var(--color-ink-bright);
}

.c-deck-sheet__text {
  margin-top: var(--space-4);
  font-size: var(--size-body);
  line-height: 1.55;
  color: var(--color-ink);
}

/* Wide enough for either label, so it keeps its size and place when pressed. */
.c-deck-sheet__coop {
  grid-row: 2;
  grid-column: 4 / -1;
  place-self: end center;
  min-width: min(100%, 16rem);
  margin-top: var(--space-4);
}

.c-deck-sheet__squad {
  margin-top: var(--space-8);
}

.c-deck-sheet__group--active {
  grid-column: span 3;
}

.c-deck-sheet__group--inactive {
  grid-column: span 2;
}

.c-deck-sheet__role {
  padding-bottom: var(--space-2);
  border-bottom: 1px solid var(--color-line-strong);
  font-family: var(--font-label);
  font-size: var(--size-label-m);
  font-weight: 600;
  letter-spacing: var(--track-label-tight);
  text-transform: uppercase;
  color: var(--color-ink-muted);
}

.c-deck-sheet__group--active > .c-deck-sheet__role {
  border-color: var(--faction);
  color: var(--faction-text);
}

.c-deck-sheet__seats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  column-gap: var(--space-4);
  margin-top: var(--space-4);
  list-style: none;
}

.c-deck-sheet__group--inactive > .c-deck-sheet__seats {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.c-deck-sheet__card {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  border-radius: var(--radius-s);
  background: none;
  cursor: zoom-in;
  transition: box-shadow var(--dur-2) var(--ease-out);
}

.c-deck-sheet__card:hover {
  box-shadow: 0 0 0 2px var(--faction);
}

.c-deck-sheet__character {
  margin: var(--space-3) 0 0;
  font-size: var(--size-body-l);
  font-weight: 600;
  line-height: 1.2;
}

.c-deck-sheet__programs {
  margin-top: var(--space-1);
  list-style: none;
}

.c-deck-sheet__program {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  width: 100%;
  min-height: 2rem;
  padding: 0.3rem 0;
  border: 0;
  background: none;
  color: var(--color-ink);
  font: inherit;
  font-size: var(--size-body-s);
  line-height: 1.35;
  text-align: left;
  cursor: zoom-in;
}

.c-deck-sheet__program:hover > .c-deck-sheet__program-name {
  color: var(--faction-text);
  text-decoration: underline;
  text-underline-offset: 0.1875rem;
}

.c-deck-sheet__slot {
  color: var(--color-ink-soft);
}

.c-deck-sheet__program-name {
  min-width: 0;
}

/* A box of its own goes to the next line whole, and breaks only when wider than that line. */
.c-deck-sheet__long {
  display: inline-block;
  max-width: 100%;
}

.c-deck-sheet__character.is-new,
.c-deck-sheet__program.is-new > .c-deck-sheet__program-name {
  font-weight: 600;
  color: var(--faction-text);
}

.c-deck-sheet__library {
  row-gap: var(--space-4);
  margin-top: var(--space-6);
}

.c-deck-sheet__library > .c-deck-sheet__role {
  grid-column: 1 / -1;
}

.c-deck-sheet__library-rule {
  grid-column: span 3;
  line-height: 1.5;
}

.c-deck-sheet__scrolls {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  grid-column: span 2;
  column-gap: var(--space-4);
  align-content: start;
  list-style: none;
}

@media (min-width: 48em) {
  /* The words run longer here, so the art stands larger and lower. */
  .c-deck-sheet--expansion .c-deck-sheet__art {
    grid-row: 1 / -1;
    width: min(100%, 21rem * var(--shape));
    margin-top: -4.5rem;
  }

  /* Six rows shared by every seat (role, card, name, three programs), so each program starts level with its neighbours. */
  .c-deck-sheet__squad {
    grid-template-rows: repeat(6, auto);
  }

  .c-deck-sheet__group,
  .c-deck-sheet__seats,
  .c-deck-sheet__seat,
  .c-deck-sheet__stack,
  .c-deck-sheet__programs {
    display: grid;
    grid-template-rows: subgrid;
  }

  .c-deck-sheet__seat,
  .c-deck-sheet__stack,
  .c-deck-sheet__programs {
    grid-template-columns: minmax(0, 1fr);
  }

  .c-deck-sheet__group,
  .c-deck-sheet__seat {
    grid-row: 1 / -1;
  }

  .c-deck-sheet__seats,
  .c-deck-sheet__stack,
  .c-deck-sheet__programs {
    grid-row: 2 / -1;
  }

  .c-deck-sheet__card {
    align-self: start;
  }
}

@media (min-width: 48em) and (max-width: 67.99em) {
  .c-deck-sheet__program {
    gap: 0.3rem;
    font-size: var(--size-m);
  }
}

@media (max-width: 47.99em) {
  .c-deck-sheet__head {
    display: block;
  }

  .c-deck-sheet__art {
    float: right;
    width: calc(6.5rem * var(--shape));
    margin: -3.25rem -0.5rem 0 var(--space-3);
  }

  /* It would take a second line here, and move the button under the finger. */
  .c-deck-sheet__adapted {
    display: none;
  }

  .c-deck-sheet__coop {
    width: 100%;
    margin-top: var(--space-5);
  }

  .c-deck-sheet__squad,
  .c-deck-sheet__library {
    grid-template-columns: minmax(0, 1fr);
  }

  .c-deck-sheet__squad {
    row-gap: var(--space-6);
  }

  .c-deck-sheet__group,
  .c-deck-sheet__library-rule,
  .c-deck-sheet__scrolls {
    grid-column: 1;
  }

  .c-deck-sheet__scrolls {
    grid-template-columns: minmax(0, 1fr);
  }

  .c-deck-sheet__seats,
  .c-deck-sheet__group--inactive > .c-deck-sheet__seats {
    grid-template-columns: minmax(0, 1fr);
    row-gap: var(--space-4);
  }

  .c-deck-sheet__seat {
    display: grid;
    grid-template-columns: 6.5rem minmax(0, 1fr);
    gap: var(--space-4);
    align-items: start;
  }

  .c-deck-sheet__character {
    margin-top: 0;
  }

  .c-deck-sheet__program {
    align-items: center;
    min-height: 2.75rem;
  }

  /* Keeps a focused control clear of the header and of DeckPager, stuck to the screen's foot. */
  .c-deck-sheet button {
    scroll-margin-top: calc(var(--nav-height) + var(--space-2));
    scroll-margin-bottom: calc(var(--pager-height) + var(--pager-gap) + 1rem + env(safe-area-inset-bottom, 0px));
  }
}

/* The narrowest seats: the longest words with no soft hyphen ("Combustion") need the room. */
@media (min-width: 60em) and (max-width: 63.99em) {
  .c-deck-sheet__program {
    gap: 0.2rem;
  }
}

@media (max-width: 21.99em) {
  .c-deck-sheet__seat {
    grid-template-columns: 6.25rem minmax(0, 1fr);
    gap: var(--space-3);
  }

  .c-deck-sheet__program {
    gap: 0.25rem;
    font-size: var(--size-m);
  }
}

/* Large browser text on a phone. */
@media (max-width: 19.99em) {
  .c-deck-sheet {
    padding: 1.25rem 0.75rem;
    overflow-wrap: anywhere;
  }

  .c-deck-sheet__name {
    font-size: 1.125rem;
  }

  .c-deck-sheet__art {
    float: none;
    margin-inline: auto;
  }

  .c-deck-sheet__coop {
    white-space: normal;
  }

  .c-deck-sheet__seat {
    grid-template-columns: minmax(0, 1fr);
  }

  .c-deck-sheet__card {
    width: 6.5rem;
  }
}
</style>
