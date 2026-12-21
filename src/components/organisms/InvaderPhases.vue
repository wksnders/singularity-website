<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import web from '@/assets/invader/phase-web.svg';
import ArtFrame from '@/components/atoms/ArtFrame.vue';
import CardGlyph from '@/components/atoms/CardGlyph.vue';
import CardImage from '@/components/atoms/CardImage.vue';
import CostTag from '@/components/atoms/CostTag.vue';
import DnaStrand from '@/components/atoms/DnaStrand.vue';
import RamTube from '@/components/atoms/RamTube.vue';
import InvaderPhasePlaque from '@/components/molecules/InvaderPhasePlaque.vue';
import PhaseColumn from '@/components/molecules/PhaseColumn.vue';
import SpecimenArtGrowth from '@/components/molecules/SpecimenArtGrowth.vue';
import { CARD_PARAM } from '@/composables/useCardParam';
import { useIntersection } from '@/composables/useIntersection';
import { INVADED, useInvaderPhaseDemo } from '@/composables/useInvaderPhaseDemo';
import { UNDER_48EM, useMediaQuery, viewHeight } from '@/composables/useMediaQuery';
import { t } from '@/content';
import strand from '@/data/strands/phases.json';
import { characterById, invaderArt } from '@/data/universe';
import { glideToElement } from '@/site/glide';
import { INVADER_PHASES, deconstructorCountFor, demoStepOf, invaderPhaseTitle } from '@/site/invader';
import type { InvaderPhase } from '@/site/invader';
import { pictureSources } from '@/site/links';

const props = defineProps<{ playerCount: number }>();

const k = (key: string, vars?: Record<string, string | number>) => t(`incursion.invader.phase.${key}`, vars);
const ERADICATION = demoStepOf('eradication');

/* The height of each phase's number on the strand, in the scene's units. */
const NODES: Record<InvaderPhase, number> = { initialize: 110, resistance: 88, corruption: 120, spread: 96, eradication: 126, update: 104 };
/* phase-web.svg is drawn for this place and size, with 60 units to spare on every side. */
const GROWTH = { art: 'tethers', x: 1038, y: 2748, size: 176 } as const;
const TUBE = { rest: 0.76, spent: 0.25, refreshed: 0.84 };
const STACK = [0, 1, 2, 3];
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']);
const cardSizes = '(max-width: 47.99em) 100px, 130px';

const resisting = characterById('moka');
const corrupted = characterById('calamity');
const tethers = invaderArt.programs.tethers.name;
const card = (src: string, alt = '') => ({ src, alt });

const phone = useMediaQuery(UNDER_48EM);
const section = ref<HTMLElement | null>(null);
const list = ref<HTMLElement | null>(null);
const plaque = ref<InstanceType<typeof InvaderPhasePlaque> | null>(null);

const deconstructors = computed(() => deconstructorCountFor(props.playerCount));
const demo = useInvaderPhaseDemo(() => deconstructors.value, (passed) => plaque.value?.progress(passed));
const { step: at, playing, paused, filled, zoomed, caption, sizers, spoken, live, readout, label, restartLabel } = demo;

const running = computed(() => at.value > 0);
const tubeLevel = computed(() => (!running.value ? TUBE.rest : filled.value ? TUBE.refreshed : TUBE.spent));
const active = computed(() =>
  deconstructors.value > 0
    ? card(invaderArt.cards.deconstructor, k('alt.activeDeconstructor'))
    : card(invaderArt.cards.invader, k('alt.activeInvader')),
);
const laidOut = computed(() => phone.value && at.value === ERADICATION);

/* On phones the page follows the phase being played until the reader scrolls. */
let following = false;

async function follow() {
  await nextTick();
  const phase = list.value?.children[at.value - 1] ?? list.value?.lastElementChild;
  const panel = plaque.value?.$el as HTMLElement | undefined;
  if (!(phase instanceof HTMLElement) || !panel) return;
  const top = phase.getBoundingClientRect().top;
  const bottom = panel.getBoundingClientRect().bottom;
  const nav = parseFloat(getComputedStyle(phase).scrollMarginTop) || 0;
  if (top >= nav - 1 && bottom <= viewHeight() + 1) return;
  const fits = bottom - top <= viewHeight() - nav;
  void glideToElement(fits ? phase : panel, false, { focus: false, align: fits ? 'start' : 'end' });
}

watch(at, () => {
  if (phone.value && following && running.value) void follow();
});

function pressAndFollow(act: () => void) {
  const was = at.value;
  following = true;
  act();
  if (phone.value && playing.value && at.value === was) void follow();
}
const jump = (to: number) => pressAndFollow(() => demo.jump(to));

function letGo(event: Event) {
  if (event instanceof KeyboardEvent && !SCROLL_KEYS.has(event.key)) return;
  following = false;
}

const LET_GO = ['wheel', 'touchmove', 'keydown'] as const;
onMounted(() => LET_GO.forEach((name) => addEventListener(name, letGo, { passive: true })));
onBeforeUnmount(() => LET_GO.forEach((name) => removeEventListener(name, letGo)));

useIntersection(section, (entry) => {
  if (!entry.isIntersecting && playing.value) demo.toggle();
});

/* The card detail covers the page, so the demo pauses under it, and closing it resumes a demo this pause stopped. */
const route = useRoute();
let pausedForCard = false;
watch(
  () => route.query[CARD_PARAM],
  (open) => {
    if (open && playing.value) {
      demo.toggle();
      pausedForCard = true;
    } else if (!open && pausedForCard) {
      pausedForCard = false;
      if (paused.value) demo.toggle();
    }
  },
);
</script>

<template>
  <section id="phase" ref="section" class="c-inv-phase" aria-labelledby="phase-title" tabindex="-1">
    <h2 id="phase-title" class="l-sr-only">{{ k('heading') }}</h2>
    <div class="c-inv-phase__scene" :class="{ 'is-idle': !running }" :style="{ '--at': at }">
      <div class="c-inv-phase__strand">
        <DnaStrand :data="strand" />
        <SpecimenArtGrowth v-bind="GROWTH" />
        <img class="c-inv-phase__web" :style="{ '--x': GROWTH.x, '--y': GROWTH.y }" :src="web" alt="" loading="lazy" decoding="async" />
      </div>

      <ol ref="list" class="c-inv-phase__list" role="list">
        <PhaseColumn
          v-for="(phase, i) in INVADER_PHASES"
          :key="phase"
          :n="i + 1"
          :name="invaderPhaseTitle(phase)"
          :text="k(`text.${phase}`)"
          :node="NODES[phase]"
          :running="running"
          :now="at === i + 1"
          :quiet="(phase === 'resistance' || phase === 'corruption') && at > i + 1"
          :style="{ '--i': i + 1 }"
          @jump="jump(i + 1)"
        >
          <div v-if="phase === 'initialize'" class="c-inv-phase__ram">
            <RamTube :level="tubeLevel" />
            <CostTag class="c-inv-phase__chip" :class="{ 'is-shown': at === demoStepOf('initialize') && filled }">{{ k('chips.ram') }}</CostTag>
          </div>

          <div v-else-if="phase === 'resistance' || phase === 'corruption'" class="c-inv-phase__picture" :class="{ 'is-empty': running, 'is-now': at === i + 1 }">
            <div class="c-inv-phase__invaded">
              <div class="c-inv-phase__frame" :class="{ 'is-lit': phase === 'corruption' }">
                <ArtFrame
                  :class="`c-inv-phase__character c-inv-phase__character--${phase}`"
                  :art="(phase === 'resistance' ? resisting : corrupted)?.art ?? null"
                  placeholder=""
                  ratio="640 / 784"
                  fit="contain"
                  :sources="pictureSources((phase === 'resistance' ? resisting : corrupted)?.art.src ?? null)"
                  :sizes="cardSizes"
                />
                <span class="c-inv-phase__name">{{ phase === 'resistance' ? k('chips.invaded', { name: resisting?.name ?? '' }) : corrupted?.name }}</span>
              </div>
              <svg v-if="phase === 'resistance'" class="c-inv-phase__token" viewBox="0 0 44 44" role="img" :aria-label="k('token')">
                <path d="M22 11L31 15V23C31 28 27 32 22 34C17 32 13 28 13 23V15Z" />
              </svg>
              <CostTag v-else class="c-inv-phase__damage">1 <CardGlyph name="corruption" /></CostTag>
            </div>
            <div class="c-inv-phase__none" aria-hidden="true">
              <b>{{ k('chips.noneInvaded') }}</b>
              <span>{{ k(phase === 'resistance' ? 'chips.noToken' : 'chips.noneCorrupted') }}</span>
            </div>
          </div>

          <div v-else-if="phase === 'spread'" class="c-inv-phase__picture">
            <CardImage
              class="c-inv-phase__card c-inv-phase__card--invade"
              :class="{ 'is-waiting': running && at < demoStepOf('spread'), 'is-attached': at >= demoStepOf('spread') }"
              :art="card(invaderArt.cards.invade, t('incursion.invader.setup.tray.invade'))"
              placeholder=""
              :sizes="cardSizes"
            />
            <CardImage
              v-if="running && INVADED"
              class="c-inv-phase__card"
              :art="{ ...INVADED.cardArt, alt: k('alt.lowest', { name: INVADED.name }) }"
              placeholder=""
              :sizes="cardSizes"
            />
          </div>

          <div v-else-if="phase === 'eradication'" class="c-inv-phase__picture c-inv-phase__picture--stack" :class="{ 'is-away': laidOut }">
            <CardImage v-for="n in STACK" :key="n" class="c-inv-phase__back" :style="{ '--n': n }" :art="card(invaderArt.backs.stages[0])" placeholder="" :sizes="cardSizes" />
            <CardImage
              class="c-inv-phase__card c-inv-phase__card--tethers"
              :class="{ 'is-held': running && at < ERADICATION, 'is-revealed': at >= ERADICATION }"
              :art="card(invaderArt.cards.tethers, tethers)"
              placeholder=""
              :sizes="cardSizes"
            />
          </div>

          <CardImage
            v-else
            class="c-inv-phase__card c-inv-phase__card--active"
            :class="{ 'is-lit': at === demoStepOf('update') || at === demoStepOf('initialize') }"
            :art="active"
            placeholder=""
            :sizes="cardSizes"
          />

          <template v-if="phase === 'eradication' && laidOut" #after>
            <CardImage class="c-inv-phase__large" :art="card(invaderArt.cards.tethers, k('alt.tethers'))" placeholder="" sizes="90vw" />
          </template>
        </PhaseColumn>
      </ol>

      <div v-if="!phone" class="c-inv-phase__zoom" :class="{ 'is-on': zoomed }" :aria-hidden="!zoomed" @click="zoomed && jump(ERADICATION + 1)">
        <CardImage class="c-inv-phase__zoomed" :art="card(invaderArt.cards.tethers, k('alt.tethers'))" placeholder="" sizes="400px" />
      </div>

      <InvaderPhasePlaque
        ref="plaque"
        class="c-inv-phase__plaque"
        :caption="caption"
        :sizers="sizers"
        :spoken="spoken"
        :readout="readout"
        :label="label"
        :restart-label="restartLabel"
        :playing="playing"
        :paused="paused"
        :live="live"
        @toggle="pressAndFollow(demo.toggle)"
        @restart="pressAndFollow(demo.restart)"
        @next="pressAndFollow(demo.next)"
        @jump="jump"
      />
    </div>
  </section>
</template>

<style>
.c-inv-phase {
  position: relative;
  max-width: 75rem;
  margin: 0 auto;
  container-type: inline-size;
}

/* The scene is 1200 units wide, and its top is unit 2340 of the strand's drawing. */
.c-inv-phase__scene {
  --u: calc(100cqw / 1200);

  position: relative;
}

.c-inv-phase__strand {
  position: absolute;
  inset: calc(-2340 * var(--u)) 0 auto;
}

.c-inv-phase__web {
  position: absolute;
  left: calc((var(--x) - 60) * var(--u));
  top: calc((var(--y) - 60) * var(--u));
  width: calc(296 * var(--u));
  max-width: none;
}

.c-inv-phase__list {
  position: relative;
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  width: calc(1080 * var(--u));
  margin: 0 0 0 calc(20 * var(--u));
  padding: 0;
  list-style: none;
}

.c-inv-phase__ram,
.c-inv-phase__picture {
  position: relative;
  width: calc(124 * var(--v));
  height: calc(173 * var(--v));
}

.c-inv-phase__ram {
  display: grid;
  justify-items: center;
  align-items: start;
}

.c-inv-phase__chip {
  position: absolute;
  left: 50%;
  top: -2.125rem;
  opacity: 0;
  translate: -50% 0.375rem;
  transition: opacity var(--dur-inv-strike), translate var(--dur-inv-strike);
}

.c-inv-phase__chip.is-shown {
  opacity: 1;
  translate: -50% 0;
}

.c-inv-phase__invaded {
  height: 100%;
  transition: opacity var(--dur-4);
}

.c-inv-phase__frame {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: 0.5rem;
  background: linear-gradient(var(--color-invader-frame-top), var(--color-invader-frame-foot));
  box-shadow: inset 0 0 0 1px rgba(var(--rgb-ink), 0.12), 0 0.75rem 1.125rem rgba(var(--rgb-shade), 0.7);
}

.c-inv-phase__frame.is-lit,
.c-inv-phase__card.is-lit {
  box-shadow: 0 0 0 2px var(--color-invader-lock), 0 0 1.625rem rgba(var(--rgb-invader-lamp-glow), 0.65), 0 0.625rem 0.875rem rgba(var(--rgb-shade), 0.7);
}

.c-inv-phase__frame .c-inv-phase__character {
  position: absolute;
  left: calc(-16 * var(--v));
  top: calc(-6 * var(--v));
  width: calc(156 * var(--v));
  background: none;
}

.c-inv-phase__frame .c-inv-phase__character--corruption {
  left: calc(-8 * var(--v));
  width: calc(140 * var(--v));
}

.c-inv-phase__name {
  position: absolute;
  inset: auto 0 0;
  padding: 0.375rem 0.5rem;
  background: rgba(var(--rgb-invader-plate), 0.85);
  font: 700 0.8125rem / 1 var(--font-display);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--color-ink);
}

.c-inv-phase__token {
  position: absolute;
  right: calc(-16 * var(--v));
  top: calc(-16 * var(--v));
  width: calc(44 * var(--v));
  height: calc(44 * var(--v));
  border-radius: 50%;
  background: radial-gradient(circle at 40% 35%, var(--color-invader-token-lit), var(--color-invader-token) 45%, var(--color-invader-token-shade));
  box-shadow: inset 0 0 0 calc(3 * var(--v)) var(--color-invader-figure-ground), inset 0 0 0 calc(5 * var(--v)) var(--color-invader-lock), 0 0 0.875rem rgba(var(--rgb-invader-lock), 0.6);
  fill: var(--color-invader-token-ink);
}

.c-inv-phase__damage {
  position: absolute;
  left: 50%;
  top: 0.5rem;
  display: flex;
  align-items: center;
  gap: 0.375rem;
  font-size: 1.125rem;
  translate: -50% 0;
}

.c-inv-phase__none {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.625rem;
  border: 2px dashed rgba(var(--rgb-invader-steel), 0.28);
  border-radius: 0.625rem;
  text-align: center;
  opacity: 0;
  transition: opacity var(--dur-4), border-color var(--dur-2), box-shadow var(--dur-2);
}

.c-inv-phase__none b {
  font: 700 1.1875rem / 1.05 var(--font-display);
  color: var(--color-ink);
}

.c-inv-phase__none span {
  font: 600 0.8125rem / 1.25 var(--font-label);
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: rgba(var(--rgb-ink), 0.6);
}

.is-empty > .c-inv-phase__invaded {
  opacity: 0;
}

.is-empty > .c-inv-phase__none {
  opacity: 1;
}

.is-empty.is-now > .c-inv-phase__none {
  border-color: var(--color-invader-lock);
  box-shadow: 0 0 1.375rem rgba(var(--rgb-invader-lamp-glow), 0.45), inset 0 0 1.125rem rgba(var(--rgb-invader-lamp-glow), 0.18);
}

.c-inv-phase__card,
.c-inv-phase__back {
  position: absolute;
  left: 0;
  top: 0;
  width: calc(124 * var(--v));
  box-shadow: 0 0.625rem 0.875rem rgba(var(--rgb-shade), 0.7);
  transition: box-shadow var(--dur-2), transform var(--dur-4), opacity var(--dur-2);
}

.c-inv-phase__card--active {
  position: relative;
}

/* The Invade falls behind the character it attaches to, its title showing above. */
.c-inv-phase__card--invade.is-waiting {
  opacity: 0;
  transform: translateY(calc(-150 * var(--v)));
}

.c-inv-phase__card--invade.is-attached {
  transform: translateY(calc(-34 * var(--v)));
  transition: transform var(--dur-inv-drop) var(--ease-inv-land), opacity var(--dur-2);
}

.c-inv-phase__picture--stack {
  left: calc(-13 * var(--v));
}

.c-inv-phase__back {
  left: calc((0 - var(--n)) * var(--v));
  top: calc((14 - 2 * var(--n)) * var(--v));
  width: calc(104 * var(--v));
}

.c-inv-phase__card--tethers {
  left: calc(30 * var(--v));
  rotate: 5deg;
  box-shadow: 0 0 0 2px var(--color-invader-lamp), 0 0 1.375rem rgba(var(--rgb-invader-lamp-glow), 0.6), 0 0.625rem 0.875rem rgba(var(--rgb-shade), 0.7);
}

.c-inv-phase__card--tethers.is-held {
  transform: translateY(calc(16 * var(--v))) scale(0.94);
  box-shadow: none;
}

.c-inv-phase__card--tethers.is-revealed {
  transform: translateY(calc(-10 * var(--v))) scale(1.04);
}

.c-inv-phase__zoom {
  position: absolute;
  inset: 0;
  z-index: var(--z-raised);
  display: grid;
  justify-items: center;
  align-items: start;
  padding-top: calc(40 * var(--u));
  background: radial-gradient(60% 70% at 50% 45%, rgba(var(--rgb-shade), 0.82), rgba(var(--rgb-shade), 0.6));
  opacity: 0;
  visibility: hidden;
  cursor: pointer;
  transition: opacity var(--dur-4), visibility var(--dur-4);
}

.c-inv-phase__zoom.is-on {
  opacity: 1;
  visibility: visible;
}

.c-inv-phase__zoomed {
  width: max(17rem, calc(380 * var(--u)));
  box-shadow: 0 0 0 2px var(--color-invader-lock), 0 0 3.125rem rgba(var(--rgb-invader-lamp-glow), 0.55), 0 1.875rem 4.375rem rgba(var(--rgb-shade), 0.8);
  transform: scale(0.33);
  transform-origin: 110% 50%;
  transition: transform var(--dur-inv-zoom) var(--ease-out);
}

.c-inv-phase__zoom.is-on .c-inv-phase__zoomed {
  transform: none;
}

.c-inv-phase__plaque {
  z-index: var(--z-above);
  margin-top: 3.75rem;
}

/* A list down a dotted line; while the demo runs, its controls sit under the phase it is on. */
@media (max-width: 47.99em) {
  .c-inv-phase {
    margin-top: 4.5rem;
    padding-inline: var(--gutter);
  }

  .c-inv-phase__scene {
    display: flex;
    flex-direction: column;
  }

  .c-inv-phase__strand {
    display: none;
  }

  .c-inv-phase__list {
    display: contents;
  }

  .c-inv-phase__list > * {
    order: calc(var(--i) * 10);
    scroll-margin-top: var(--scroll-offset);
  }

  .c-inv-phase__plaque {
    order: calc(var(--at) * 10 + 5);
    margin: 0.5rem 0 1.625rem;
  }

  .c-inv-phase__scene.is-idle .c-inv-phase__plaque {
    order: 100;
  }

  .c-inv-phase__picture.is-away {
    display: none;
  }

  .c-inv-phase__chip {
    top: 0.375rem;
  }

  .c-inv-phase__card--invade.is-attached {
    transform: translateY(calc(-24 * var(--v)));
  }

  .c-inv-phase__card--invade.is-attached,
  .c-inv-phase__card--invade.is-attached + .c-inv-phase__card {
    top: 0.875rem;
  }

  .c-inv-phase__none {
    padding: 0.25rem;
  }

  .c-inv-phase__none b {
    font-size: 1rem;
  }

  .c-inv-phase__none span {
    font-size: 0.6875rem;
  }

  .c-phase-col .c-inv-phase__large {
    grid-column: 1 / -1;
    box-shadow: 0 0 0 2px var(--color-invader-lock), 0 0 2rem rgba(var(--rgb-invader-lamp-glow), 0.5);
  }
}

@media (prefers-reduced-motion: reduce) {
  .c-inv-phase :is(.c-inv-phase__chip, .c-inv-phase__invaded, .c-inv-phase__none, .c-inv-phase__card, .c-inv-phase__zoom, .c-inv-phase__zoomed) {
    transition: none;
  }
}

@media (forced-colors: active) {
  .c-inv-phase__frame,
  .c-inv-phase__card.is-lit {
    outline: 2px solid Highlight;
  }

  .c-inv-phase__zoom {
    background: Canvas;
  }
}
</style>
