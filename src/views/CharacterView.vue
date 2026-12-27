<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import BaseLink from '@/components/atoms/BaseLink.vue';
import BrandMark from '@/components/atoms/BrandMark.vue';
import FaceToggle from '@/components/atoms/FaceToggle.vue';
import MonoLabel from '@/components/atoms/MonoLabel.vue';
import UiButton from '@/components/atoms/UiButton.vue';
import Breadcrumbs from '@/components/molecules/Breadcrumbs.vue';
import CardFace from '@/components/molecules/CardFace.vue';
import CardText from '@/components/molecules/CardText.vue';
import ContentCard from '@/components/molecules/ContentCard.vue';
import EmptyState from '@/components/molecules/EmptyState.vue';
import FactionStrip from '@/components/molecules/FactionStrip.vue';
import MarkdownBlock from '@/components/molecules/MarkdownBlock.vue';
import MissingCardNote from '@/components/molecules/MissingCardNote.vue';
import PrintingChips from '@/components/molecules/PrintingChips.vue';
import SectionBand from '@/components/molecules/SectionBand.vue';
import CardPool from '@/components/organisms/CardPool.vue';
import type { PoolCard, PoolGroup } from '@/components/organisms/CardPool.vue';
import CardDetail from '@/components/organisms/CardDetail.vue';
import StackBuilder, { slotButtonId } from '@/components/organisms/StackBuilder.vue';
import type { StackSlot } from '@/components/organisms/StackBuilder.vue';
import { useCardParam } from '@/composables/useCardParam';
import { useDocumentTitle } from '@/composables/useDocumentTitle';
import { useEntityDoc } from '@/composables/useEntityDoc';
import { useMediaQuery } from '@/composables/useMediaQuery';
import { usePoolPanel } from '@/composables/usePoolPanel';
import { provideSections } from '@/composables/useSections';
import { useStack } from '@/composables/useStack';
import { slotLabel, useStackAnnouncer } from '@/composables/useStackAnnouncer';
import { useZoomUpgrade } from '@/composables/useZoomUpgrade';
import { t } from '@/content';
import { firstParagraph } from '@/content/excerpt';
import { cardBySlug } from '@/site/cards';
import { seedsFor } from '@/data/expansionDecks';
import { SLOT_KEYS } from '@/data/starterStacks';
import type { StackSeed } from '@/data/starterStacks';
import {
  brandById,
  brandsOf,
  chapters,
  characterById,
  characters,
  factionById,
  factionsOf,
  membersOfFaction,
  printingsOf,
  programBySlug,
  programsOfBrand,
  resolvePrinting,
  ringNeighbours,
  stories,
} from '@/data/universe';
import { pad } from '@/site/format';
import { glideToTop } from '@/site/glide';
import { chapterHash, isHidden, pictureSources, outbound, to } from '@/site/links';

const props = defineProps<{ characterId: string }>();

/* The 20rem panel and the pool's 26.25rem flex basis stop fitting side by side near 51.25rem, and this clears that with room to spare because a media query counts the scrollbar on some engines and not others. */
const roomy = useMediaQuery('(min-width: 55em)');

const zoomed = useZoomUpgrade();

const character = computed(() => characterById(props.characterId));
const { doc, has: hasLore, meta } = useEntityDoc(() => `universe/characters/${props.characterId}`);

const epithet = computed(() => meta('epithet', character.value?.epithet ?? ''));

const loreTeaser = computed(() => firstParagraph(doc.value?.body ?? ''));

const memberships = computed(() => (character.value ? factionsOf(character.value) : []));

/* A ?faction= id in the URL is honoured only when this character belongs to that faction. */
const route = useRoute();
const scopedFaction = computed(() => {
  const id = route.query.faction;
  if (typeof id !== 'string') return null;
  return memberships.value.some((faction) => faction.id === id) ? id : null;
});

const scopeQuery = computed(() =>
  scopedFaction.value ? { faction: scopedFaction.value } : undefined,
);

/* ONE printing selector, and it is the URL: a second local ref would let the hero's chips and the zoom's disagree. */
const cardParam = useCardParam({ isKnown: (slug) => Boolean(cardBySlug(slug)) });
const printingId = computed(() => cardParam.printing.value ?? 'standard');

function choosePrinting(id: string): void {
  cardParam.setPrinting(id);
  void glideToTop();
}

const printings = computed(() => (character.value ? printingsOf(character.value) : []));

const active = computed(() => {
  const c = character.value;
  if (!c) return null;
  const chosen = printings.value.find((p) => p.id === printingId.value) ?? printings.value[0];
  return resolvePrinting(c, chosen);
});

const name = computed(() => meta('name', character.value?.name ?? ''));
useDocumentTitle(() => name.value);

const nameEl = ref<HTMLElement | null>(null);
let nameObserver: ResizeObserver | null = null;

function fitName(): void {
  const el = nameEl.value;
  if (!el) return;
  el.style.fontSize = '';
  if (!window.matchMedia('(min-width: 56.25em)').matches) return;
  const over = el.scrollWidth / el.clientWidth;
  if (over > 1) el.style.fontSize = `${(parseFloat(getComputedStyle(el).fontSize) / over) * 0.98}px`;
}

watch(name, () => nextTick(fitName));

watch(
  nameEl,
  (el, previous) => {
    if (previous) nameObserver?.unobserve(previous);
    if (el) nameObserver?.observe(el);
  },
  { flush: 'post' },
);

onMounted(() => {
  nameObserver = new ResizeObserver(() => fitName());
  if (nameEl.value) nameObserver.observe(nameEl.value);
  void document.fonts?.ready.then(fitName);
});

onBeforeUnmount(() => nameObserver?.disconnect());

const castPool = computed(() =>
  scopedFaction.value ? membersOfFaction(scopedFaction.value) : characters,
);

const poolLabel = computed(() => {
  const scoped = scopedFaction.value ? factionById(scopedFaction.value) : null;
  return scoped ? scoped.name : t('character.castLabel');
});

const siblings = computed(() => {
  const pool = castPool.value;
  const ring = ringNeighbours(pool, pool.findIndex((c) => c.id === props.characterId));
  /* A cast of one is its own neighbour both ways; a pager that leads back here is worse than none. */
  if (!ring || pool.length < 2) return { prev: null, next: null, position: null };
  const hop = (c: (typeof pool)[number]) => ({
    label: c.name,
    to: to('character', { characterId: c.id }, { query: scopeQuery.value }),
  });
  return {
    prev: hop(ring.prev),
    next: hop(ring.next),
    position: { label: poolLabel.value, ...ring.position },
  };
});

const playedBrands = computed(() => (character.value ? brandsOf(character.value) : []));

const brandJumpNames = computed(() => playedBrands.value.map((b) => b.name).join(' · '));

const poolBrands = computed(() => {
  const common = brandById('common');
  const own = playedBrands.value.filter((b) => b.id !== 'common');
  return common ? [...own, common] : own;
});

const groups = computed<PoolGroup[]>(() =>
  poolBrands.value.map((brand) => {
    const faction = brand.factionId ? factionById(brand.factionId) : null;
    return {
      id: brand.id,
      name: brand.name,
      color: faction?.color ?? null,
      textColor: faction?.colorText ?? null,
      icon: brand.icon,
      to: to('brand', { brandId: brand.id }),
      linkLabel: `${t('character.aboutBrand')} ${brand.name} →`,
      note: brand.id === 'common' ? t('character.commonNote') : null,
      cards: programsOfBrand(brand.id).map((program) => ({
        slug: program.slug,
        name: program.name,
        brandId: brand.id,
        brandName: brand.name,
        cardArt: program.cardArt,
      })),
    };
  }),
);

/* `?brand=` takes a comma-separated list, and the split in `matchesFacet` must stay in step or this link lands on an empty gallery. */
const galleryQuery = computed(() => ({ brand: poolBrands.value.map((b) => b.id).join(',') }));

const poolPrograms = computed(() => poolBrands.value.flatMap((brand) => programsOfBrand(brand.id)));

const seeds = computed(() => seedsFor(props.characterId));

const {
  programs: stackPrograms,
  count: stackCount,
  dropped: stackDropped,
  seedId: stackSeedId,
  armed,
  fromLink: stackFromLink,
  has: inStack,
  arm,
  chooseInto,
  clearSlot,
  load: loadStack,
  clear: clearStack,
} = useStack({
  characterId: () => props.characterId,
  pool: () => poolPrograms.value,
  seeds: () => seeds.value,
});

const building = ref(false);
const { say, announce, hush } = useStackAnnouncer({
  count: () => stackCount.value,
  programs: () => stackPrograms.value,
});

watch(
  stackFromLink,
  (linked) => {
    if (!linked) return;
    building.value = true;
    arm();
  },
  { immediate: true },
);

const stackSlots = computed<StackSlot[]>(() =>
  SLOT_KEYS.map((key, index) => ({
    key,
    index,
    label: slotLabel(index),
    program: stackPrograms.value[index] ?? null,
    armed: armed.value === index,
  })),
);

function toggleBuilding(): void {
  building.value = !building.value;
  hush();
  if (!building.value) {
    arm(null);
    return;
  }

  selected.value = null;
  arm();
  void nextTick(() => document.getElementById('stack')?.focus({ preventScroll: true }));
}

function choose(id: string): void {
  announce(chooseInto(id));
}

/* The pressed remove button sits inside the subtree this clears, so focus must be restored here. */
function clear(index: number): void {
  announce(clearSlot(index));
  void nextTick(() =>
    document.getElementById(slotButtonId(index))?.focus({ preventScroll: true }),
  );
}

function loadSeed(seed: StackSeed): void {
  announce(loadStack(seed));
}

const selected = ref<PoolCard | null>(null);
const face = ref<'card' | 'art'>('card');
const zoomedRow = computed(() =>
  cardParam.slug.value ? cardBySlug(cardParam.slug.value) : null,
);

function pick(card: PoolCard): void {
  if (building.value) {
    choose(card.slug);
    return;
  }
  selected.value = card;
  const program = programBySlug(card.slug);
  /* The panel is off screen below the breakpoint, so a tap opens the dialog instead. */
  if (!roomy.value && program) openCard(program.slug);
}

const zoomFace = ref<'card' | 'art'>('card');

/* A bare `{ hash }` resolves with an empty query, which would drop `?printing=`, `?faction=`, `?card=` and `?stack=`. */
const hashOnly = (hash: string) => ({ hash, query: route.query });

function openCard(slug: string, open: 'card' | 'art' = 'card'): void {
  zoomFace.value = open;
  cardParam.openCard(slug);
}

function openCharacterCard(open: 'card' | 'art' = 'card'): void {
  selected.value = null;
  openCard(props.characterId, open);
}

/* The character's own card is drawn in two places that are never on screen together — alone when the page is narrow, and at the head of the stack row while building — so its props are stated once. */
const ownCard = computed(() => ({
  sizes: '210px',
  art: active.value?.cardArt ?? null,
  placeholder: t('character.cardSlot'),
  actionLabel: `${t('character.seeCardLarge')}: ${active.value?.name ?? ''}`,
}));

const selectedProgram = computed(() =>
  selected.value ? programBySlug(selected.value.slug) : null,
);

const detailArt = computed(() => {
  const subject = selectedProgram.value ?? active.value;
  return face.value === 'art' ? subject?.sceneArt : subject?.cardArt;
});

const detailName = computed(() => (selected.value ? selected.value.name : active.value?.name));

/* Artist credit is per art surface, never shared between them. */
const artistOf = (art?: { artist?: string | null } | null) =>
  art?.artist || t('character.artistSlot');

const {
  program: panelProgram,
  hasCard: panelHasCard,
  art: panelArt,
  name: panelName,
  kicker: panelKicker,
  zoomLabel: panelZoomLabel,
  fillingNote,
} = usePoolPanel({
  building: () => building.value,
  armed: () => armed.value,
  stackPrograms: () => stackPrograms.value,
  selectedProgram: () => selectedProgram.value ?? null,
  browseArt: () => detailArt.value ?? null,
  characterName: () => name.value,
  browseName: () => detailName.value ?? '',
  artistOf,
});

const appearsIn = computed(() =>
  stories
    .filter((story) => story.castIds.includes(props.characterId))
    .map((story) => ({
      story,
      chapter: chapters.find((c) => c.id === story.chapterId) ?? null,
    })),
);

const storyShown = !isHidden(to('story'));

provideSections(() =>
  ['cards', ...(hasLore.value ? ['lore'] : []), ...(storyShown ? ['stories'] : [])].map((id) => ({ id })),
);
</script>

<template>
  <template v-if="character && active">
    <div id="char-page">
      <section
        class="char__hero"
        :style="{
          '--faction': memberships[0]?.color,
          '--faction-text': memberships[0]?.colorText,
        }"
      >
        <div class="char__copy l-wrap">
          <!-- Breadcrumb segments must be pages this URL truncates to; faction and brand are not. -->
          <Breadcrumbs
            :crumbs="[
              { label: t('ia.universe.label'), to: to('universe') },
              {
                label: t('characters.hero.crumb'),
                to: to('characters', {}, { query: scopeQuery }),
              },
              { label: name },
            ]"
            :prev="siblings.prev"
            :next="siblings.next"
            :position="siblings.position"
            compact-hops
          />

          <div class="char__copy-main">
            <p class="char__epithet">{{ epithet }}</p>
            <div class="char__intro">
              <h1 ref="nameEl" class="char__name">{{ name }}</h1>

              <p class="char__quote">“{{ active.flavour }}”</p>
            </div>

            <dl class="char__facts">
              <div>
                <dt><MonoLabel tone="muted" as="span">{{ t('character.statHp') }}</MonoLabel></dt>
                <dd class="char__hp">{{ character.hp }}</dd>
              </div>
              <div class="char__facts-ability">
                <dt>
                  <MonoLabel tone="muted" as="span">{{ t('character.statAbility') }}</MonoLabel>
                </dt>
                <dd class="char__ability">
                  <span class="char__ability-name">{{ active.abilityName }}</span>
                  <CardText :text="character.abilityText" class="char__ability-text" />
                </dd>
              </div>
            </dl>

            <BaseLink v-if="playedBrands.length" :to="hashOnly('#pool')" class="char__brand-jump">
              <span class="l-sr-only">{{ t('character.brandJumpLabel') }}</span>
              <span class="char__brand-marks" aria-hidden="true">
                <BrandMark
                  v-for="brand in playedBrands"
                  :key="brand.id"
                  :icon="brand.icon"
                  :name="brand.name"
                  :color="factionById(brand.factionId ?? '')?.color"
                  :size="26"
                />
              </span>
              {{ brandJumpNames }}<span aria-hidden="true">↓</span>
            </BaseLink>

            <div v-if="loreTeaser" class="char__hero-foot">
              <p class="char__lore-teaser">{{ loreTeaser }}</p>
              <BaseLink v-if="hasLore" :to="hashOnly('#lore')" class="char__lore-link">
                {{ t('character.readTheirStory') }} <span aria-hidden="true">↓</span>
              </BaseLink>
            </div>
          </div>
        </div>

        <div class="char__art">
          <button
            type="button"
            class="char__art-frame"
            :aria-label="`${t('character.enlarge')}: ${name}`"
            @click="openCharacterCard('art')"
          >
            <ArtFrame
              :art="active.sceneArt"
              :placeholder="t('character.sceneSlot')"
              :sources="pictureSources(active.sceneArt.src)"
              :sizes="zoomed ? '2560px' : '(max-width: 899px) 100vw, 48vw'"
              eager
            />
          </button>
          <div class="char__art-caption">
            <div class="char__art-foot">
              <MonoLabel tone="muted">{{ t('character.artBy') }} {{ artistOf(active.sceneArt) }}</MonoLabel>
              <PrintingChips
                :printings="printings"
                :active-id="active.id"
                :label="t('character.printings')"
                @select="choosePrinting"
              />
            </div>
            <MonoLabel v-if="active.isReflavour" tone="accent" class="char__printed-as">
              {{ t('character.printedAs') }} {{ active.name }}
            </MonoLabel>
          </div>
        </div>
      </section>

      <div v-if="memberships.length" class="char__factions l-wrap">
        <FactionStrip
          v-for="faction in memberships"
          :key="faction.id"
          :faction="faction"
          :kicker="t('character.moreFrom')"
        />
      </div>

      <SectionBand
        id="cards"
        :heading="building ? t('character.buildTitle') : t('character.poolTitle')"
      >
        <template #before>
          <MissingCardNote
            class="char__missing"
            :slug="cardParam.missing.value"
            @dismiss="cardParam.dismissMissing()"
          />
        </template>
        <template #actions>
          <UiButton
            class="char__customize"
            :aria-expanded="building"
            aria-controls="stack"
            @click="toggleBuilding()"
          >
            {{ building ? t('character.customizeDone') : t('character.customize') }}
            <span aria-hidden="true">{{ building ? '×' : '→' }}</span>
          </UiButton>
        </template>

        <p v-if="building" class="char__pool-note">
          {{ t('character.buildNote', { name }) }}
          <BaseLink :to="to('deckBuilding')">
            {{ t('character.buildRulesExit') }} →
          </BaseLink>
        </p>
        <p v-else class="char__pool-note">{{ t('character.poolNote', { name }) }}</p>

        <div v-if="!roomy && !building" class="char__own-card">
          <CardFace
            v-bind="ownCard"
            @select="openCharacterCard()"
          >
            <template #overlay>
              <span class="c-mono c-mono--xs char__zoom-badge" aria-hidden="true">
                {{ t('character.enlarge') }}
              </span>
            </template>
          </CardFace>
        </div>

        <StackBuilder
          v-show="building"
          :slots="stackSlots"
          :count="stackCount"
          :seeds="seeds"
          :seed-id="stackSeedId"
          :dropped="stackDropped"
          :say="say"
          @choose="arm"
          @remove="clear"
          @load="loadSeed"
          @clear="announce(clearStack())"
        >
          <template #owner>
            <CardFace
              v-bind="ownCard"
              @select="openCharacterCard()"
            >
              <template #overlay>
                <span class="c-mono c-mono--xs char__zoom-badge" aria-hidden="true">
                  {{ t('character.enlarge') }}
                </span>
              </template>
            </CardFace>
          </template>
        </StackBuilder>

        <CardPool :groups="groups" :selected-id="selected?.slug ?? null" @select="pick">
          <template v-if="roomy" #panel>
            <CardFace
              v-if="panelHasCard"
              class="char__panel-card"
              radius="m"
              sizes="320px"
              :art="panelArt"
              :placeholder="t('character.cardSlot')"
              :action-label="panelZoomLabel"
              @select="panelProgram ? openCard(panelProgram.slug) : openCharacterCard()"
            >
              <template #overlay>
                <span class="c-mono c-mono--xs char__zoom-badge" aria-hidden="true">
                  {{ t('character.enlarge') }}
                </span>
              </template>
            </CardFace>
            <div v-else class="char__panel-empty">
              <MonoLabel tone="accent" as="p">{{ t('character.panelEmpty') }}</MonoLabel>
            </div>

            <MonoLabel :tone="building ? 'accent' : 'muted'" class="char__panel-kicker">
              {{ panelKicker }}
            </MonoLabel>
            <h3 v-if="panelName" class="char__panel-name">{{ panelName }}</h3>

            <FaceToggle
              v-if="!building"
              v-model="face"
              class="char__face"
              :card-label="t('character.faceCard')"
              :art-label="t('character.faceArt')"
            />

            <template v-else>
              <MonoLabel tone="faint" as="p" class="char__filling-label">
                {{ t('character.filling') }}
              </MonoLabel>
              <div
                class="char__filling"
                role="group"
                :aria-label="t('character.fillingAria')"
              >
                <button
                  v-for="slot in stackSlots"
                  :key="slot.key"
                  type="button"
                  class="c-mono c-mono--xs char__filling-slot"
                  :aria-pressed="slot.armed"
                  :aria-label="t('character.fillingSlotAria', { slot: slot.label.toLowerCase() })"
                  @click="arm(slot.index)"
                >
                  {{ slot.label }}
                </button>
              </div>
              <p class="char__panel-hint">{{ fillingNote }}</p>
            </template>

            <template v-if="!building && selected">
              <p class="char__panel-link">
                <BaseLink :to="to('cards', {}, { query: galleryQuery })">
                  {{ t('character.openInGallery') }} →
                </BaseLink>
              </p>
              <p class="char__panel-link">
                <button type="button" class="char__linkish" @click="selected = null">
                  ← {{ t('character.backToCard', { name }) }}
                </button>
              </p>
            </template>
          </template>

          <template v-if="building" #card="{ card }">
            <MonoLabel v-if="inStack(card.slug)" tone="accent" class="char__pick">
              {{ t('character.poolInStack') }}
            </MonoLabel>
          </template>

          <template #foot>
            <div class="char__pool-foot">
              <p class="char__squad-note">{{ t('character.squadNote') }}</p>
              <span class="char__pool-exits">
                <BaseLink :to="to('learn', {}, { hash: '#read' })" class="char__pool-exit">
                  {{ t('character.squadExit') }} →
                </BaseLink>
                <BaseLink :to="to('cards', {}, { query: galleryQuery })" class="char__pool-exit">
                  {{ t('character.galleryExit') }} →
                </BaseLink>
              </span>
            </div>
          </template>
        </CardPool>
      </SectionBand>

      <SectionBand
        v-if="hasLore"
        id="lore"
        :heading="t('character.loreTitle')"
      >
        <MarkdownBlock :slug="`universe/characters/${characterId}`" measure />
      </SectionBand>

      <SectionBand
        v-if="storyShown"
        id="stories"
        class="l-band--alt l-band--line-top"
        :heading="t('character.appearsIn')"
      >
        <div v-if="appearsIn.length" class="l-grid l-grid--wide">
          <ContentCard
            v-for="entry in appearsIn"
            :key="entry.story.id"
            :to="to('story', {}, { hash: chapterHash(entry.chapter?.number ?? 1) })"
            :kicker="`${t('home.chapter.label')} ${pad(entry.chapter?.number ?? 1)}`"
            :title="entry.story.title"
            :placeholder="t('character.chapterArtPlaceholder')"
          />
        </div>
        <div v-else class="l-lede">
          <p>{{ t('character.noStoriesBody') }}</p>
          <p class="char__panel-link">
            <BaseLink :link="outbound('discord')">
              {{ t('character.noStoriesDiscord') }} →
            </BaseLink>
          </p>
          <p class="char__panel-link">
            <BaseLink :to="to('story', {}, { hash: '#chapters' })">
              {{ t('character.readChapters') }} →
            </BaseLink>
          </p>
        </div>
      </SectionBand>
    </div>

    <CardDetail
      :open="cardParam.open.value"
      :row="zoomedRow"
      :printing="cardParam.printing.value"
      :open-face="zoomFace"
      @close="cardParam.close()"
      @printing="cardParam.setPrinting($event)"
    />
  </template>

  <section v-else class="l-band">
    <div class="l-wrap l-wrap--reading">
      <EmptyState :title="t('character.missingTitle')" :body="t('character.missingBody')" />
    </div>
  </section>
</template>

<style>
.char__brand-jump {
  margin-top: var(--space-5);
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  min-height: 2.75rem;
  padding: var(--space-2) var(--space-4) var(--space-2) var(--space-3);
  border: 1px solid var(--color-line);
  border-radius: var(--radius-m);
  background: rgba(var(--rgb-ink), 0.03);
  color: var(--color-ink);
  font-size: var(--size-body-s);
  font-weight: 500;
}

.char__brand-jump:hover {
  border-color: var(--color-accent);
  text-decoration: none;
}

.char__brand-marks {
  display: inline-flex;
  align-items: center;
}

/* The marks are white on transparency, so each needs an opaque plate to occlude the one behind it. */
.char__brand-marks > * {
  background: var(--color-bg);
  border-radius: 50%;
  padding: 0.1875rem;
  box-sizing: content-box;
}

.char__brand-marks > * + * {
  margin-left: -0.5rem;
}

.char__hero-foot {
  position: relative;
  margin-top: var(--space-6);
  padding-top: var(--space-5);
  border-top: 1px solid var(--color-line-strong);
}

.char__lore-teaser {
  max-width: 56ch;
  font-size: var(--size-body);
  line-height: 1.7;
  color: var(--color-ink-muted);
  /* Fixed distance, not a percentage: these teasers run 200 to 540 characters, and a proportional fade erases half a short one. */
  -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 4.5em), transparent 100%);
  mask-image: linear-gradient(to bottom, #000 calc(100% - 4.5em), transparent 100%);
}

.char__lore-link {
  position: absolute;
  left: 0;
  bottom: -0.375rem;
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  padding-right: var(--space-4);
  font-size: var(--size-body-s);
  font-weight: 500;
  white-space: nowrap;
  color: var(--color-ink);
}

.char__lore-link:hover {
  color: var(--color-accent-text);
}

.char__factions {
  margin-top: clamp(1.75rem, 4vw, 2.5rem);
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(16.25rem, 1fr));
  gap: var(--space-3);
}

.char__customize {
  flex: 0 0 auto;
}

.char__panel-empty {
  aspect-ratio: var(--ratio-card);
  display: grid;
  place-items: center;
  padding: var(--space-5);
  border: 1px dashed rgba(var(--rgb-accent), 0.4);
  border-radius: var(--radius-m);
  background: rgba(var(--rgb-accent), 0.05);
  text-align: center;
}

.char__panel-hint {
  margin-top: var(--space-2);
  font-size: var(--size-m);
  line-height: 1.55;
  color: var(--color-ink-muted);
}

.char__face {
  margin-top: var(--space-4);
  max-width: 18.75rem;
}

.char__filling-label {
  margin-top: var(--space-4);
}

.char__filling {
  margin-top: var(--space-2);
  display: flex;
  border: 1px solid var(--color-line-strong);
  border-radius: var(--radius-pill);
  overflow: hidden;
}

.char__filling-slot {
  flex: 1 1 0;
  min-width: 0;
  min-height: 2.75rem;
  padding-inline: var(--space-2);
  border: 0;
  border-left: 1px solid var(--color-line-strong);
  background: transparent;
  color: var(--color-ink-soft);
  /* A segment of one pill, so tight: three labels share its width. */
  letter-spacing: var(--track-label-tight);
  cursor: pointer;
  white-space: nowrap;
}

.char__filling-slot:first-child {
  border-left: 0;
}

.char__filling-slot[aria-pressed='true'] {
  background: rgba(var(--rgb-accent), 0.2);
  color: var(--color-ink);
}

.char__hero {
  display: flex;
  flex-wrap: wrap-reverse;
  align-items: stretch;
  border-bottom: 1px solid var(--color-line);
}

.char__copy {
  flex: 1.1 1 27.5rem;
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding-block: calc(var(--nav-height) + var(--space-8)) var(--band-y);
}

.char__copy-main {
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
}

.char__art {
  flex: 1 1 25rem;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-self: stretch;
  border-left: 0.125rem solid var(--faction);
}

.char__art-frame {
  display: block;
  width: 100%;
  padding: 0;
  border: 0;
  background: none;
  cursor: zoom-in;
  flex: 1 1 auto;
  min-height: 0;
}

@media (max-width: 56.1875em) {
  .char__art {
    border-left: 0;
    border-bottom: 0.125rem solid var(--faction);
  }

 
  .char__art-frame {
    aspect-ratio: 4 / 5;
  }
}

.char__art-frame > .c-art {
  height: 100%;
}

.char__art-foot {
  flex: 0 0 auto;
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3) var(--space-5);
  align-items: center;
  justify-content: space-between;
  padding: var(--space-4) var(--gutter) var(--space-4);
}

.char__printed-as {
  padding: 0 var(--gutter) var(--space-4);
}

.char__epithet {
  margin-top: var(--space-6);
  font-size: var(--size-body-l);
  letter-spacing: 0.04em;
  color: var(--faction-text);
}

/* Wide, the copy starts on the page's column and the hero is one screen tall: the art fills it and never sets its height, and the width cap keeps it from filling an upright monitor. */
@media (min-width: 56.25em) {
  .char__hero {
    container-type: inline-size;
    flex-wrap: nowrap;
    min-height: min(100svh, 62vw);
  }

  .char__copy {
    flex: 0 0 51.5%;
    max-width: none;
    margin: 0;
    padding-left: max(var(--gutter), calc((100cqw - var(--width-content)) / 2 + var(--gutter)));
    padding-right: var(--space-12);
    padding-bottom: var(--space-8);
  }

  .char__brand-jump {
    align-self: flex-start;
  }

  .char__art {
    position: relative;
    flex: 1 1 0;
  }

  .char__art-frame {
    position: absolute;
    inset: 0;
    height: 100%;
  }

  /* Solid enough behind the credit for the lightest art; clicks on it reach the art. */
  .char__art-caption {
    position: relative;
    margin-top: auto;
    padding-top: var(--space-16);
    background: linear-gradient(
      to top,
      rgba(var(--rgb-bg), 0.88) 0,
      rgba(var(--rgb-bg), 0.8) calc(100% - var(--space-16)),
      rgba(var(--rgb-bg), 0) 100%
    );
    pointer-events: none;
  }

  .char__art-caption :is(a, button) {
    pointer-events: auto;
  }

  /* The narrower column has room for the count, not the name of what it counts, which stays for screen readers. */
  .char__copy .c-crumbs__pool {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .char__copy .c-crumbs__hops {
    flex-shrink: 0;
  }
}

.char__intro {
  --char-name-size: clamp(2.1rem, 6.72vw, 4.2rem);
  --char-quote-size: clamp(1.0625rem, 2.2vw, 1.3125rem);

  margin-top: var(--space-2);
}

.char__name {
  font-size: var(--char-name-size);
  line-height: var(--char-name-size);
}

@media (min-width: 56.25em) {
  /* Holds a name line and two quote lines, so the facts below stay put when the next character's name or quote is shorter. */
  .char__intro {
    min-height: calc(var(--char-name-size) + var(--space-6) + 2 * 1.55 * var(--char-quote-size));
  }

  .char__name {
    white-space: nowrap;
  }
}




.char__quote {
  margin-top: var(--space-6);
  max-width: 44ch;
  font-size: var(--char-quote-size);
  line-height: 1.55;
  font-style: italic;
  color: var(--color-ink-muted);
}

.char__facts {
  margin-top: var(--space-6);
  padding-top: var(--space-5);
  border-top: 1px solid var(--color-line);
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--space-5) var(--space-8);
}


.char__facts-ability {
  flex: 1 1 17.5rem;
  min-width: 0;
}

.char__ability {
  margin: var(--space-2) 0 0;
}

.char__ability-name {
  display: block;
  font-size: var(--size-body-l);
  font-weight: 500;
}

.char__ability-text {
  display: block;
  margin-top: var(--space-2);
  max-width: 46ch;
  font-size: var(--size-body);
  line-height: 1.6;
  color: var(--color-ink-muted);
  /* A printed keyword sits on its own line, and the card face splits on the same newline. */
  white-space: pre-line;
}

.char__hp {
  margin: var(--space-2) 0 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 2.25em;
  aspect-ratio: 1;
  padding: 0 0.3em;
  border: 0.125rem solid var(--color-ink);
  border-radius: var(--radius-pill);
  font-size: 1.125rem;
  font-weight: 500;
  line-height: 1;
}



.char__linkish {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-accent-text);
  font-family: var(--font-body);
  font-size: var(--size-m);
  font-weight: 500;
  text-align: left;
  cursor: pointer;
}

.char__pool-note {
  max-width: 62ch;
  font-size: var(--size-body);
  line-height: 1.65;
  color: var(--color-ink-soft);
}

.char__own-card {
  margin-top: var(--space-6);
  max-width: 13.125rem;
}

/* On CardFace's root, so the border frames the button inside it; focus lands on that button, hence -within. */
.char__panel-card {
  border: 1px solid var(--color-line);
  border-radius: var(--radius-m);
  overflow: hidden;
  background: var(--color-surface);
  transition: border-color var(--dur-2) var(--ease-out);
}

.char__panel-card:hover,
.char__panel-card:focus-within {
  border-color: rgba(var(--rgb-accent), 0.55);
}

.char__zoom-badge {
  position: absolute;
  right: var(--space-2);
  bottom: var(--space-2);
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-s);
  background: rgba(var(--rgb-bg), 0.8);
  color: var(--color-accent-text);
}

button:hover > .char__zoom-badge,
button:focus-visible > .char__zoom-badge {
  color: var(--color-ink-bright);
}

.char__missing {
  margin-top: var(--space-4);
}

.char__panel-kicker {
  margin-top: var(--space-4);
}

.char__panel-name {
  margin-top: var(--space-1);
  font-family: var(--font-body);
  font-size: 1.25rem;
  font-weight: 500;
  letter-spacing: normal;
}

.char__panel-link {
  margin-top: var(--space-4);
  font-size: var(--size-m);
  font-weight: 500;
}

.char__pool-exit {
  font-size: var(--size-body);
  font-weight: 500;
  white-space: nowrap;
}

.char__pool-foot {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3) var(--space-6);
  align-items: center;
  justify-content: space-between;
}

.char__squad-note {
  max-width: 52ch;
  font-size: var(--size-m);
  line-height: 1.6;
  color: var(--color-ink-soft);
}

.char__pick {
  margin-top: var(--space-2);
}

.char__pool-exits {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3) var(--space-6);
  align-items: center;
}

</style>
