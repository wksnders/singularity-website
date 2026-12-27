<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import BaseLink from '@/components/atoms/BaseLink.vue';
import BrandMark from '@/components/atoms/BrandMark.vue';
import CardImage from '@/components/atoms/CardImage.vue';
import ChamferPlate from '@/components/atoms/ChamferPlate.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import BandFoot from '@/components/molecules/BandFoot.vue';
import Breadcrumbs from '@/components/molecules/Breadcrumbs.vue';
import DeckChooser from '@/components/molecules/DeckChooser.vue';
import DeckList from '@/components/molecules/DeckList.vue';
import type { DeckGroup } from '@/components/molecules/DeckList.vue';
import DeckPager from '@/components/molecules/DeckPager.vue';
import LearnRichText from '@/components/molecules/LearnRichText.vue';
import LearnTerm from '@/components/molecules/LearnTerm.vue';
import MissingCardNote from '@/components/molecules/MissingCardNote.vue';
import ModesJump from '@/components/molecules/ModesJump.vue';
import type { JumpLink } from '@/components/molecules/ModesJump.vue';
import CardDetail from '@/components/organisms/CardDetail.vue';
import DeckSheet from '@/components/organisms/DeckSheet.vue';
import PageHero from '@/components/organisms/PageHero.vue';
import { CARD_PARAM, useCardParam } from '@/composables/useCardParam';
import { UNDER_48EM, useMediaQuery } from '@/composables/useMediaQuery';
import { useQueryFilter } from '@/composables/useQueryFilter';
import { slotLabel } from '@/composables/useStackAnnouncer';
import { t } from '@/content';
import { isExpansionDeck, prebuiltDecks } from '@/data/expansionDecks';
import type { PrebuiltDeck } from '@/data/expansionDecks';
import { starterDecks } from '@/data/starterStacks';
import { brandById, characterById, factionById, factionsOf, learnHeroArt, programBySlug } from '@/data/universe';
import { cardBySlug } from '@/site/cards';
import { glideToElement } from '@/site/glide';
import { inlineSegments } from '@/site/learnPlay';
import type { LearnBlock } from '@/site/learnPlay';
import { asset, pictureSources, to } from '@/site/links';
import { scaledSizes } from '@/site/pageScale';
import { learnTexture } from '@/site/patterns';

const HERO_MIN_HEIGHT = 'min(60svh, 30rem)';
const HERO_SIZES = '(orientation: portrait) 241vw, 100vw';
const heroSources = pictureSources(learnHeroArt.src);

/* The width of .decks__figure's image: change with the styles. */
const FIGURE_SIZES = `${UNDER_48EM} 184px, (max-width: 96em) max(314px, 34vw), 516px`;
const figure = characterById('naix')!.art.src!;
const figureSources = pictureSources(figure);

const RULES = ['r1', 'r2', 'r3', 'r4'];
const rules = computed(() => RULES.map((rule) => inlineSegments(t(`deckBuilding.rules.${rule}`))));

/* Their stack holds a program of each of their two brands and a Common one, so it shows the whole brand rule. */
const example = starterDecks.find((deck) => deck.id === 'blaze-of-shadow')!.stacks.find((stack) => stack.characterId === 'kagemusha')!;
const exampleCharacter = characterById(example.characterId)!;
const exampleFactions = factionsOf(exampleCharacter);
const withFaction = (id: string) => {
  const brand = brandById(id)!;
  return { ...brand, faction: brand.factionId ? factionById(brand.factionId) : null };
};
const exampleBrands = exampleCharacter.brandIds.map(withFaction);
const allowedBrands = [...exampleBrands, withFaction('common')];
const examplePrograms = example.programSlugs.map((slug, n) => {
  const program = programBySlug(slug)!;
  return { program, brand: brandById(program.brandId), slot: slotLabel(n) };
});

const paragraph = (key: string): LearnBlock[] => [{ kind: 'p', text: t(`deckBuilding.rules.terms.${key}`) }];
/* By the id in the rules' {id|words} marks. */
const terms = computed<Record<string, LearnBlock[]>>(() => ({
  allegiance: paragraph('color'),
  origin: paragraph('origin'),
  brands: paragraph('brands'),
}));
/* The book prints these in bold. */
const BOLD_TERMS = ['allegiance', 'brands'];

function noteOf(deck: PrebuiltDeck): string | null {
  if (isExpansionDeck(deck)) return t('deckBuilding.decks.expansion', { name: brandById(deck.brandId)!.name });
  return deck.kind === 'starter' ? t('deckBuilding.decks.starter') : null;
}
/* The book's order. */
const deckFactions = [...new Set(starterDecks.map((deck) => deck.factionId))];
const groups = computed<DeckGroup[]>(() =>
  deckFactions.map((factionId) => ({
    faction: factionById(factionId)!,
    decks: prebuiltDecks.filter((deck) => deck.factionId === factionId).map((deck) => ({ id: deck.id, name: deck.name, note: noteOf(deck) })),
  })),
);

const route = useRoute();
const { value: deckId, set: setDeck } = useQueryFilter('deck');
const zoom = useCardParam({ isKnown: (slug) => Boolean(cardBySlug(slug)) });
const zoomed = computed(() => (zoom.slug.value ? cardBySlug(zoom.slug.value) : null));

const SECTIONS = [
  { id: 'rules', title: 'deckBuilding.rules.title' },
  { id: 'decks', title: 'deckBuilding.decks.title' },
  { id: 'sideboards', title: 'deckBuilding.side.title' },
];
/* The router does not scroll for a change of query alone, so a jump keeps all of it but the card. */
const jumps = computed<JumpLink[]>(() => {
  const query = { ...route.query };
  delete query[CARD_PARAM];
  return [
    ...SECTIONS.map(({ id, title }) => ({ key: id, name: t(title), to: to('deckBuilding', {}, { hash: `#${id}`, query }) })),
    { key: 'learn', name: t('deckBuilding.back'), to: to('learn'), out: true, back: true },
  ];
});

const picked = computed(() => prebuiltDecks.find((deck) => deck.id === deckId.value) ?? prebuiltDecks[0]);
const phone = useMediaQuery(UNDER_48EM);
const oneColumn = useMediaQuery('(max-width: 59.99em)');
const browse = ref<HTMLElement | null>(null);
const openDeck = ref<HTMLElement | null>(null);
const list = ref<InstanceType<typeof DeckList> | null>(null);
const chooser = ref<InstanceType<typeof DeckChooser> | null>(null);
const pager = ref<InstanceType<typeof DeckPager> | null>(null);

function land(instant: boolean): void {
  if (openDeck.value) void glideToElement(openDeck.value, instant, { focus: false });
}
let landing: { instant: boolean } | null = null;

function pick(id: string): void {
  landing = null;
  setDeck(id);
}

/* The tiles above can take more or fewer rows in another faction, so the page moves only once the new deck is drawn. Picking the open deck changes nothing, and must still go to it. */
function goTo(id: string, instant: boolean): void {
  pick(id);
  if (id === picked.value.id) void nextTick(() => land(instant));
  else landing = { instant };
}
watch(
  picked,
  () => {
    if (landing) land(landing.instant);
    landing = null;
  },
  { flush: 'post' },
);

const said = ref('');
watch(picked, (deck) => (said.value = deck.name));
const onAdapt = (adapted: boolean) => (said.value = adapted ? t('deckBuilding.decks.adapted') : picked.value.name);

/* Turning a phone swaps the controls, so focus moves from the old ones to the open deck's button. */
watch(phone, async () => {
  const at = document.activeElement;
  const held = browse.value?.contains(at) && !openDeck.value?.contains(at);
  if (!held && !pager.value?.open) return;
  await nextTick();
  (chooser.value ?? list.value)?.focusPicked();
});
</script>

<template>
  <PageHero :art="learnHeroArt" :sources="heroSources" :sizes="HERO_SIZES" :min-height="HERO_MIN_HEIGHT" tone="clear">
    <Breadcrumbs :crumbs="[{ label: t('ia.learn.label'), to: to('learn') }, { label: t('deckBuilding.title') }]" />
    <h1 class="l-page-title">{{ t('deckBuilding.title') }}</h1>
  </PageHero>

  <div class="decks" :style="learnTexture()">
    <ModesJump :links="jumps" :label="t('wayfinding.onThisPage')" />
    <div class="l-wrap">
      <MissingCardNote class="decks__missing" :slug="zoom.missing.value" @dismiss="zoom.dismissMissing()" />
    </div>

    <section id="rules" tabindex="-1" class="l-band decks__band decks__band--rules">
      <div class="l-wrap">
        <ChamferPlate :tabbed="false" sheen class="decks__plate decks__rules">
          <div>
            <h2 class="decks__title">{{ t('deckBuilding.rules.title') }}</h2>
            <p class="l-lede decks__lede">{{ t('deckBuilding.rules.lede') }}</p>
            <ul class="decks__list">
              <li v-for="(rule, n) in rules" :key="n">
                <template v-for="(part, p) in rule" :key="p"
                  ><LearnTerm
                    v-if="part.kind === 'term'"
                    :id="part.id"
                    :text="part.text"
                    :own="terms[part.id]"
                    :class="{ 'decks__term--bold': BOLD_TERMS.includes(part.id) }"
                    ><template v-if="part.id === 'allegiance'" #default
                      ><span v-for="brand in exampleBrands" :key="brand.id" class="decks__brand"
                        ><BrandMark :icon="brand.icon" :name="brand.name" :size="26" /><span
                          >{{ brand.name }}<span class="decks__brand-faction" :style="{ color: brand.faction?.colorText }">{{ brand.faction?.name }}</span></span
                        ></span
                      ><span class="decks__links"
                        >{{ t('deckBuilding.rules.terms.allegiance', { name: exampleCharacter.name }) }}<BaseLink
                          v-for="faction in exampleFactions"
                          :key="faction.id"
                          :to="to('faction', { factionId: faction.id }, { hash: '#characters' })"
                          class="decks__link"
                          :style="{ color: faction.colorText }"
                          >{{ t('deckBuilding.rules.terms.allegianceLink', { name: faction.name }) }} <span aria-hidden="true">→</span></BaseLink
                        ></span
                      ><span class="decks__links decks__links--universal"
                        >{{ t('deckBuilding.rules.terms.universal') }}<BaseLink :to="to('universal')" class="decks__link"
                          >{{ t('deckBuilding.rules.terms.universalLink') }} <span aria-hidden="true">→</span></BaseLink
                        ></span
                      ></template
                    ></LearnTerm
                  ><strong v-else-if="part.kind === 'bold'">{{ part.text }}</strong
                  ><template v-else-if="part.kind === 'text'">{{ part.text }}</template></template
                >
              </li>
            </ul>
          </div>

          <div class="decks__example">
            <div>
              <button
                type="button"
                class="decks__card"
                :aria-label="`${t('character.enlarge')}: ${exampleCharacter.name}`"
                @click="zoom.openCard(exampleCharacter.id)"
              >
                <CardImage :art="exampleCharacter.cardArt" :placeholder="exampleCharacter.name" sizes="220px" />
              </button>
              <MonoLabel class="decks__label">{{ t('deckBuilding.rules.allowed') }}</MonoLabel>
              <ul class="decks__key">
                <li v-for="brand in allowedBrands" :key="brand.id">
                  <BrandMark :icon="brand.icon" :name="brand.name" :size="26" />
                  <span
                    ><LearnTerm v-if="brand.id === 'common'" id="brands" :text="brand.name" :own="terms.brands" /><template v-else>{{ brand.name }}</template
                    ><span v-if="brand.faction" class="decks__brand-faction" :style="{ color: brand.faction.colorText }">{{ brand.faction.name }}</span></span
                  >
                </li>
              </ul>
            </div>
            <div>
              <div class="decks__pile">
                <button
                  v-for="({ program }, n) in examplePrograms"
                  :key="program.slug"
                  type="button"
                  class="decks__card decks__card--pile"
                  :style="{ '--n': n }"
                  :aria-label="`${t('character.enlarge')}: ${program.name}`"
                  @click="zoom.openCard(program.slug)"
                >
                  <CardImage :art="program.cardArt" :placeholder="program.name" sizes="180px" />
                </button>
              </div>
              <MonoLabel class="decks__label">{{ t('deckBuilding.rules.stack') }}</MonoLabel>
              <ul class="decks__key">
                <li v-for="{ program, brand, slot } in examplePrograms" :key="program.slug">
                  <BrandMark :icon="brand?.icon" :name="brand?.name ?? ''" :size="26" labelled />
                  <span><span class="decks__slot">{{ slot }}</span> {{ program.name }}</span>
                </li>
              </ul>
            </div>
          </div>
        </ChamferPlate>
      </div>
    </section>

    <section id="decks" tabindex="-1" class="l-band decks__band decks__band--decks">
      <span class="decks__edge" aria-hidden="true" />
      <div class="l-wrap">
        <h2 class="decks__title">{{ t('deckBuilding.decks.title') }}</h2>
        <p class="l-lede l-lede--wide decks__lede">{{ t('deckBuilding.decks.lede') }}</p>
        <p class="l-lede l-lede--wide decks__more">{{ t('deckBuilding.decks.overlap') }}</p>
        <p class="l-lede l-lede--wide decks__more">{{ t('deckBuilding.decks.expansions') }}</p>

        <p class="l-sr-only" role="status">{{ said }}</p>
        <div ref="browse" class="decks__browse">
          <DeckChooser v-if="phone" ref="chooser" :groups="groups" :picked="picked.id" @faction="pick" @pick="goTo($event, false)" />
          <nav v-else :aria-label="t('deckBuilding.decks.pick')">
            <DeckList ref="list" :groups="groups" :picked="picked.id" @pick="oneColumn ? goTo($event, false) : pick($event)" />
          </nav>
          <div class="decks__column">
            <div ref="openDeck" class="decks__open">
              <DeckSheet :key="picked.id" :deck="picked" @open="zoom.openCard" @adapt="onAdapt" />
            </div>
            <DeckPager v-if="phone" ref="pager" :groups="groups" :picked="picked.id" @pick="goTo($event, true)" />
          </div>
        </div>
      </div>
    </section>

    <section id="sideboards" tabindex="-1" class="l-band decks__band decks__band--side">
      <div class="l-wrap">
        <ChamferPlate :tabbed="false" sheen class="decks__plate decks__side">
          <picture class="decks__figure">
            <source v-for="source in figureSources" :key="source.type" :type="source.type" :srcset="source.srcset" :sizes="scaledSizes(FIGURE_SIZES)" />
            <img :src="asset(figure)" alt="" width="1280" height="1568" loading="lazy" decoding="async" />
          </picture>
          <div>
            <h2 class="decks__title">{{ t('deckBuilding.side.title') }}</h2>
            <p class="l-lede l-lede--wide decks__lede">{{ t('deckBuilding.side.lede') }}</p>
            <ul class="decks__list">
              <li v-for="rule in RULES" :key="rule"><LearnRichText :text="t(`deckBuilding.side.${rule}`)" /></li>
            </ul>
          </div>
        </ChamferPlate>
        <BandFoot class="decks__side-foot" size="l" :to="to('rules')" :label="t('modes.exit')" />
      </div>
    </section>
  </div>

  <CardDetail :open="zoom.open.value" :row="zoomed" :printing="zoom.printing.value" @close="zoom.close()" @printing="zoom.setPrinting($event)" />
</template>

<style>
.decks {
  /* DeckPager's height and its gap from the screen's foot; DeckSheet keeps focused controls clear of both. */
  --pager-height: 3.25rem;
  --pager-gap: 0.75rem;

  --card: 11rem;
  --step: 2.25rem;
  /* The pile stands as tall as the character's card. */
  --card-wide: calc(var(--card) + var(--step) * 0.6);
  --pile-card: calc(var(--card) * 0.76);
  --pile-wide: calc(var(--pile-card) + var(--step) * 2);
  --cards-gap: clamp(1.25rem, 3vw, 2.5rem);
  --columns-gap: clamp(2rem, 6vw, 5rem);
  --plate-pad: clamp(1.5rem, 3.4vw, 2.75rem);
  /* From the rules panel's right side to where its foot steps up, a little before the cards. */
  --cards-from: calc(var(--card-wide) + var(--cards-gap) + var(--pile-wide) + var(--plate-pad) + var(--columns-gap) * 0.9);

  /* The cut at the head of the next section lines up under that step. */
  --seam-cut: 2.5rem;
  --seam-at: calc(50% + min(50%, var(--width-content) / 2) - var(--gutter) - var(--cards-from));
}

/* Both would widen the page: a rollover, laid out before it is moved inside the window, and the empty margins of a deck's art. */
.decks__band {
  overflow-x: clip;
}

/* A rollover low in the example hangs over the section below. */
.decks__band--rules {
  position: relative;
  z-index: var(--z-raised);
}

.decks__band--decks {
  position: relative;
  isolation: isolate;
}

.decks__missing {
  margin-top: var(--space-6);
}

/* ::after is the ground; ::before, the lit line along its cut, is the same shape 1px larger. */
.decks__edge {
  position: absolute;
  inset: calc(-1 * var(--seam-cut)) 0 0;
  z-index: -1;
  pointer-events: none;
}

.decks__edge::before,
.decks__edge::after {
  --line: 0px;

  content: '';
  position: absolute;
  inset: 0;
  clip-path: polygon(
    0 calc(var(--seam-cut) + var(--line)),
    calc(var(--seam-at) + var(--line) * 0.4) calc(var(--seam-cut) + var(--line)),
    calc(var(--seam-at) + var(--seam-cut) + var(--line) * 0.4) var(--line),
    100% var(--line),
    100% 100%,
    0 100%
  );
}

.decks__edge::before {
  --seam-ink: rgba(var(--rgb-accent), 0.45);

  bottom: 50%;
  background: linear-gradient(to right, transparent, var(--seam-ink) 18% 82%, transparent);
}

.decks__edge::after {
  --line: 1px;

  background: color-mix(in srgb, var(--color-bg-alt), var(--color-accent) 4%);
  mask-image: linear-gradient(to top, transparent, #000 26rem);
}

.decks__title {
  font-size: var(--size-h2);
  line-height: 1.05;
}

.decks__lede {
  margin-top: var(--space-4);
  color: var(--color-ink);
}

.decks__more {
  margin-top: var(--space-2);
}

/* The panel's foot steps up by --rise, starting --rise-from from the right side. Two classes beat .c-plate's own --plate whatever order a build puts the stylesheets in. */
.decks__plate.c-plate {
  --rise: 2.5rem;
  --plate: polygon(
    var(--chamfer) 0,
    calc(100% - var(--chamfer)) 0,
    100% var(--chamfer),
    100% calc(100% - var(--rise) - var(--chamfer)),
    calc(100% - var(--chamfer)) calc(100% - var(--rise)),
    calc(100% - var(--rise-from) + var(--rise)) calc(100% - var(--rise)),
    calc(100% - var(--rise-from)) 100%,
    var(--chamfer) 100%,
    0 calc(100% - var(--chamfer)),
    0 var(--chamfer)
  );

  padding: var(--plate-pad);
}

.decks__rules.c-plate {
  --rise-from: var(--cards-from);

  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--space-8) var(--columns-gap);
  align-items: start;
}

.decks__list {
  display: grid;
  gap: var(--space-4);
  margin-top: var(--space-5);
  padding-left: var(--space-6);
  list-style: none;
  font-size: var(--size-body-xl);
  line-height: 1.5;
}

.decks__list > li {
  position: relative;
}

.decks__list > li::before {
  content: '›';
  position: absolute;
  left: calc(var(--space-6) * -1);
  color: var(--color-ink-faint);
}

.decks__list strong,
.decks__term--bold > .c-term__word {
  font-weight: 700;
  color: var(--color-ink-bright);
}

.decks__list .c-term__tip:has(.decks__links) {
  width: min(20rem, calc(100vw - 2.5rem));
}

.decks__brand,
.decks__key > li {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.decks__brand {
  margin-top: var(--space-2);
  line-height: 1.25;
  color: var(--color-ink);
}

.decks__brand-faction {
  display: block;
  font-size: var(--size-s);
}

.decks__links {
  display: block;
  margin-top: var(--space-2);
}

.decks__links--universal {
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-line-strong);
}

.decks__link {
  display: flex;
  gap: 0.35em;
  align-items: center;
  width: fit-content;
  min-height: 2rem;
  font-weight: 600;
}

@media (pointer: coarse) {
  .decks__link {
    min-height: 2.75rem;
  }
}

.decks__example {
  display: flex;
  gap: var(--cards-gap);
  align-items: flex-start;
}

.decks__card {
  display: block;
  width: var(--card-wide);
  padding: 0;
  border: 0;
  border-radius: var(--radius-s);
  background: none;
  cursor: zoom-in;
}

.decks__card:hover {
  box-shadow: 0 0 0 2px var(--color-accent);
}

/* As the book draws a stack: the top program in front, and each one under it with its brand showing in the corner. */
.decks__pile {
  position: relative;
  /* Keeps its layers under the rollovers. */
  isolation: isolate;
  width: var(--pile-wide);
  height: calc(var(--card-wide) / (var(--ratio-card)));
}

.decks__card--pile {
  position: absolute;
  top: calc(var(--n) * (100% - var(--pile-card) / (var(--ratio-card))) / 2);
  left: calc(var(--n) * var(--step));
  z-index: calc(3 - var(--n));
  width: var(--pile-card);
}

.decks__card--pile:not(:hover, :focus-visible) {
  box-shadow: 0 0.4rem 1rem rgba(var(--rgb-shade), 0.6);
}

.decks__label {
  margin-top: var(--space-4);
}

.decks__key {
  display: grid;
  gap: var(--space-2);
  margin-top: var(--space-2);
  list-style: none;
  font-size: var(--size-body-s);
}

.decks__slot {
  color: var(--color-ink-soft);
}

.decks__browse {
  display: grid;
  grid-template-columns: 13rem minmax(0, 1fr);
  gap: var(--space-8);
  align-items: start;
  margin-top: var(--space-8);
}

.decks__column {
  min-width: 0;
}

.decks__open {
  scroll-margin-top: calc(var(--nav-height) + var(--space-4));
}

/* The foot steps up far enough for the link that sits in it. */
.decks__side.c-plate {
  --figure: clamp(16rem, 28vw, 27rem);
  --rise: 3.25rem;
  --rise-from: calc(var(--figure) + var(--plate-pad) + var(--space-10) * 0.9);

  display: grid;
  grid-template-columns: minmax(0, 1fr) var(--figure);
  gap: var(--space-10);
}

/* Its underline is level with the panel's bottom edge. */
.decks__side-foot.c-bandfoot {
  position: relative;
  width: fit-content;
  margin: -2.75rem 0 0 auto;
}

/* As the printed books stand a character: whole, in front, with the head over the panel's top edge. */
.decks__figure {
  position: relative;
  order: 1;
  pointer-events: none;
}

.decks__figure > img {
  position: absolute;
  right: -2.25rem;
  bottom: 2rem;
  width: auto;
  max-width: none;
  height: clamp(24rem, 41vw, 39.5rem);
}

@media (min-width: 60em) {
  /* The cards break over the panel's top edge. */
  .decks__example {
    margin-top: -5rem;
    padding-bottom: calc(var(--rise) - var(--space-3));
  }

  .decks__band--rules.l-band,
  .decks__band--side.l-band {
    padding-top: calc(var(--band-y) + 2.5rem);
  }
}

@media (min-width: 48em) and (max-width: 84.99em) {
  /* The text runs taller here, so the figure hangs from the top edge. */
  .decks__figure > img {
    top: -5rem;
    right: -1.5rem;
    bottom: auto;
  }
}

@media (max-width: 59.99em) {
  .decks {
    --seam-at: 61%;
  }

  .decks__rules.c-plate {
    --rise: 2rem;
    --rise-from: 38%;

    grid-template-columns: minmax(0, 1fr);
  }

  .decks__browse {
    grid-template-columns: minmax(0, 1fr);
  }

  .decks__side-foot.c-bandfoot .c-btn {
    font-size: var(--size-body);
  }
}

@media (max-width: 47.99em) {
  /* The two cards side by side measure 2.28 × --card and the gap, and must stay on the panel on the narrowest phones. */
  .decks {
    --card: min(8rem, (100vw - 7.5rem) / 2.28);
    --step: calc(var(--card) * 0.2);
    --seam-at: 50%;
    --seam-cut: 1.25rem;
  }

  .decks__rules.c-plate {
    --rise: 1rem;
    --rise-from: 50%;
  }

  /* The deck's art rises into this gap, and the scroll margin below keeps it clear of the header. */
  .decks__browse {
    gap: 3.5rem;
  }

  .decks__open {
    scroll-margin-top: calc(var(--nav-height) + 2.75rem);
  }

  .decks__side.c-plate {
    --rise: 0rem;
    --rise-from: 50%;

    display: block;
  }

  .decks__side-foot.c-bandfoot {
    margin: var(--space-4) 0 0;
  }

  /* The width leaves room for the heading's longest word on the narrowest phones. */
  .decks__figure {
    float: right;
    width: min(11.5rem, 100vw - 11.5rem);
    margin: calc(var(--plate-pad) * -1 - 5.25rem) calc(var(--plate-pad) * -0.8) -1.75rem 0;
  }

  .decks__figure > img {
    position: static;
    width: 100%;
    height: auto;
  }
}

/* Large browser text on a phone: nothing fits side by side. */
@media (max-width: 18em) {
  .decks {
    --card: min(8rem, (100vw - 6rem) / 1.16);
    --plate-pad: 0.75rem;
  }

  .decks__title {
    font-size: var(--size-h3);
  }

  .decks__list {
    padding-left: var(--space-3);
    font-size: var(--size-body);
    overflow-wrap: anywhere;
  }

  .decks__list > li::before {
    left: calc(var(--space-3) * -1);
  }

  .decks__example {
    flex-direction: column;
    padding-bottom: var(--rise);
  }

  .decks__figure {
    float: none;
    margin: 0 auto var(--space-4);
  }
}
</style>
