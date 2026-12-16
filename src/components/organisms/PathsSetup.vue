<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import PathsBattlefield from '@/components/molecules/PathsBattlefield.vue';
import PathsAltar from '@/components/molecules/PathsAltar.vue';
import IncursionHead from '@/components/molecules/IncursionHead.vue';
import PathsStepTabs from '@/components/molecules/PathsStepTabs.vue';
import { useMediaQuery } from '@/composables/useMediaQuery';
import { useReached } from '@/composables/useReached';
import { t } from '@/content';
import { AREAS, BOARD_ASPECT, DIFFICULTY_CALLOUTS, protocolOf, stackOf } from '@/site/pathsBattlefield';
import type { Area, Callout, Region } from '@/site/pathsBattlefield';
import { pathById, paths, pathsRules, tickPath } from '@/site/paths';
import type { SquadDeal } from '@/site/paths';

const props = defineProps<{ mark: string; deal: SquadDeal }>();
defineEmits<{ shuffle: [] }>();

const RING_TICKS = 60;
/* A scroll still settling from a click must not undo what the click lit. */
const ACTIVATION_SETTLE_MS = 600;

const label = (key: Area) => t(`incursion.paths.setup.areas.${key}`);
const area = (key: Area, text = label(key)): Region => ({ box: AREAS[key], label: text });
const stacks = (): Region[] => paths.map((p) => ({ box: stackOf(p.id), pathId: p.id }));
const protocols = (): Region[] => paths.map((p) => ({ box: protocolOf(p.id), pathId: p.id }));

/** What each setup step lights, keyed by the setup ids in paths-rules.json (the same in every locale); a step missing here lights nothing. */
const LIGHTS: Record<string, () => { regions: Region[]; callouts?: Callout[]; shuffle?: boolean }> = {
  'setup-split-squads': () => ({
    regions: [area('squadOmega', t('incursion.paths.squads.omega')), area('squadTheta', t('incursion.paths.squads.theta'))],
    shuffle: true,
  }),
  'setup-deal-programs': () => ({ regions: stacks() }),
  'setup-turn-stacks': () => ({ regions: stacks() }),
  'setup-hide-protocol': () => ({ regions: protocols() }),
  'setup-assault-deck': () => ({ regions: [area('assaultDeck')] }),
  'setup-shared-cards': () => ({ regions: [area('commonCards'), area('sealingTalismans'), area('ravenousDead')] }),
  'setup-difficulty': () => ({
    regions: DIFFICULTY_CALLOUTS.map((c) => area(c.area)),
    callouts: DIFFICULTY_CALLOUTS.map((c) => ({
      x: c.x,
      y: c.y,
      effect: t(`incursion.common.difficulty.${c.effect}`),
      advice: t('incursion.common.difficulty.firstGame', { advice: t(`incursion.common.difficulty.${c.advice}`) }),
    })),
  }),
};

/* From tablet width up the step tabs sit on the board's slate; on phones that strip is too small for them, so they sit under the board. */
const onSlate = useMediaQuery('(min-width: 48em)');

const steps = computed(() => pathsRules('setup'));
const index = ref(0);
const step = computed(() => steps.value[index.value]);
const lights = computed(() => LIGHTS[step.value?.id ?? '']?.() ?? { regions: [] });
const last = computed(() => steps.value.length - 1);

/* The callouts are drawn on the board only; this is the same advice for screen readers. */
const spokenCallouts = computed(() =>
  step.value?.id !== 'setup-difficulty'
    ? ''
    : DIFFICULTY_CALLOUTS.map((c) =>
        t('incursion.common.difficulty.recSpoken', {
          area: label(c.area),
          effect: t(`incursion.common.difficulty.${c.effect}Spoken`),
          advice: t(`incursion.common.difficulty.${c.advice}`),
        }),
      ).join(' '),
);

const section = ref<HTMLElement | null>(null);
const titleEls: HTMLElement[] = [];
const scrolled = useReached(() => titleEls[index.value] ?? null, section);

/* A step control (click or focus) lights the table wherever the page is; scrolling the step title back across the bottom of the view hands control back. */
const forced = ref(false);
let forcedAt = 0;
watch(scrolled, () => {
  if (performance.now() - forcedAt > ACTIVATION_SETTLE_MS) forced.value = false;
});
const armed = computed(() => scrolled.value || forced.value);

function force() {
  forced.value = true;
  forcedAt = performance.now();
}

function go(i: number) {
  index.value = Math.min(last.value, Math.max(0, i));
  force();
}

/* Who is in each squad after a reshuffle: the board itself is hidden from screen readers. */
const dealt = ref('');
watch(
  () => props.deal,
  (deal) => {
    const name = (id: string | undefined) => (id ? pathById(id)?.name ?? '' : '');
    dealt.value = t('incursion.paths.setup.dealt', {
      omega: t('incursion.paths.squads.omega'),
      theta: t('incursion.paths.squads.theta'),
      a: name(deal[0][0]),
      b: name(deal[0][1]),
      c: name(deal[1][0]),
      d: name(deal[1][1]),
    });
  },
);

const RING = Array.from({ length: RING_TICKS }, (_, k) => tickPath(k, RING_TICKS, k % 5 ? 46.5 : 45, 48.5)).join('');
</script>

<template>
  <section id="setup" ref="section" class="l-band l-band--alt c-paths-setup" tabindex="-1" aria-labelledby="setup-title">
    <div class="l-wrap">
      <IncursionHead heading-id="setup-title" :heading="t('incursion.paths.setup.heading')" :line="t('incursion.paths.setup.line')" />

      <div class="c-paths-setup__altar" :style="{ '--board-aspect': BOARD_ASPECT }">
        <div class="c-paths-setup__ring" aria-hidden="true">
          <svg viewBox="-50 -50 100 100" focusable="false"><path :d="RING" /></svg>
        </div>
        <span class="c-paths-setup__keystone" aria-hidden="true">
          <img :src="mark" alt="" width="384" height="384" loading="lazy" decoding="async" />
        </span>
        <p class="c-paths-setup__carving">
          <span>{{ t('incursion.paths.setup.guide') }}<i aria-hidden="true">◆</i></span>
          <span><i aria-hidden="true">◆</i>{{ t('incursion.paths.setup.guideFor') }}</span>
        </p>

        <PathsAltar class="c-paths-setup__slab">
          <PathsBattlefield
            class="c-paths-setup__board"
            :deal="deal"
            :regions="lights.regions"
            :callouts="lights.callouts ?? []"
            :armed="armed"
            :show-shuffle="Boolean(lights.shuffle)"
            :shuffle-label="t('incursion.paths.setup.shuffle')"
            :alt="t('incursion.paths.setup.boardAlt')"
            @shuffle="$emit('shuffle')"
          >
            <template v-if="onSlate" #tray>
              <PathsStepTabs tray :steps="steps" :index="index" @go="go" @focus="force" />
            </template>
          </PathsBattlefield>

          <PathsStepTabs v-if="!onSlate" :steps="steps" :index="index" @go="go" @focus="force" />

          <div class="c-paths-setup__panel">
            <!-- aria-disabled, not disabled: a disabled button drops the keyboard focus it holds. -->
            <button type="button" class="c-paths-setup__page" :aria-label="t('incursion.paths.setup.prev')" :aria-disabled="index === 0" @click="index > 0 && go(index - 1)">←</button>
            <!-- aria-hidden: the live region below speaks the open step. -->
            <div class="c-paths-setup__texts" aria-hidden="true">
              <div v-for="(s, i) in steps" :key="s.id" class="c-paths-setup__text" :class="{ 'is-on': i === index }">
                <p :ref="(el) => (titleEls[i] = el as HTMLElement)" class="c-paths-setup__title">{{ s.title }}</p>
                <p class="c-paths-setup__body">{{ s.body }}</p>
              </div>
            </div>
            <button type="button" class="c-paths-setup__page" :aria-label="t('incursion.paths.setup.next')" :aria-disabled="index === last" @click="index < last && go(index + 1)">→</button>
          </div>

          <div class="l-sr-only" aria-live="polite">
            <h3>{{ step?.title }}</h3>
            <p>{{ step?.body }}</p>
            <p v-if="spokenCallouts">{{ spokenCallouts }}</p>
          </div>
          <p class="l-sr-only" aria-live="polite">{{ dealt }}</p>
        </PathsAltar>
      </div>
    </div>
  </section>
</template>

<style>
/* isolation keeps the ring (z-index: -1) above this band's background. Clip sideways only: the ring's lower ticks are meant to run on into the next section, behind its heading. */
.c-paths-setup {
  position: relative;
  isolation: isolate;
  overflow-x: clip;
}

/* On short views the board narrows so the whole altar (keystone, board and step text) fits under the nav bar at once. The altar narrows with it, by the slab's side padding (4.5rem), but never below 47rem, where the step text would start to wrap onto more lines. --altar-chrome is the altar's height less the board, plus a little air: keep it in step with the slab's padding and the panel. */
.c-paths-setup__altar {
  --keystone-width: 7rem;
  --altar-chrome: 16.75rem;
  --board-max: calc((100svh - var(--nav-height) - var(--altar-chrome)) * (var(--board-aspect)));

  position: relative;
  max-width: clamp(47rem, calc(var(--board-max) + 4.5rem), 62rem);
  margin: 0 auto;
}

/* The floor keeps a very short view from shrinking the board to nothing. */
.c-paths-setup__board {
  justify-self: center;
  width: 100%;
  max-width: max(18rem, var(--board-max));
}

/* Cut into the stone's top band, one half either side of the keystone; each half hugs the keystone and wraps away from it when the altar is narrow. */
.c-paths-setup__carving {
  position: absolute;
  z-index: var(--z-top);
  inset: 1.15rem 0 auto;
  display: flex;
  gap: calc(var(--keystone-width) + 2.5rem);
  padding-inline: var(--space-5);
  font: 600 var(--size-label-xs) / 1.3 var(--font-label);
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: rgba(var(--rgb-ink), 0.55);
  text-shadow:
    0 -1px 0 rgba(var(--rgb-shade), 0.85),
    0 1px 0 rgba(var(--rgb-threat), 0.25);
}

.c-paths-setup__carving span {
  flex: 1 1 0;
}

.c-paths-setup__carving span:first-child {
  text-align: right;
}

.c-paths-setup__carving i {
  margin-inline: 0.6em;
  font-style: normal;
}

/* Faded out at the top so it never runs behind the heading. */
.c-paths-setup__ring {
  position: absolute;
  z-index: -1;
  left: 50%;
  top: 56%;
  width: min(92rem, 170vw);
  aspect-ratio: 1;
  translate: -50% -50%;
  pointer-events: none;
}

.c-paths-setup__ring svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  fill: none;
  stroke: rgba(var(--rgb-ink), 0.16);
  stroke-width: 0.35;
  filter: drop-shadow(0 0 2px rgba(var(--rgb-threat), 0.5));
  mask: linear-gradient(180deg, transparent 12%, var(--color-bg) 32%);
  -webkit-mask: linear-gradient(180deg, transparent 12%, var(--color-bg) 32%);
}

.c-paths-setup__slab {
  display: grid;
  gap: var(--space-6);
  padding: clamp(3.25rem, 4.5vw, 3.75rem) clamp(1.25rem, 3vw, 2.25rem) clamp(1.25rem, 3vw, 2.25rem);
}

.c-paths-setup__keystone {
  --wedge: polygon(0 0, 100% 0, 78% 100%, 22% 100%);

  position: absolute;
  z-index: var(--z-top);
  left: 50%;
  top: -1.1rem;
  display: grid;
  place-items: center;
  width: var(--keystone-width);
  height: 4.6rem;
  translate: -50% 0;
  background: linear-gradient(180deg, var(--color-altar-raised-top), var(--color-altar-raised-foot));
  clip-path: var(--wedge);
  box-shadow: inset 0 1px 0 rgba(var(--rgb-threat), 0.9);
}

.c-paths-setup__keystone::before {
  content: '';
  position: absolute;
  inset: 2px;
  background: linear-gradient(180deg, var(--color-altar-inset-top), var(--color-altar-inset-foot));
  clip-path: var(--wedge);
}

.c-paths-setup__keystone::after {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--color-threat);
  opacity: 0.7;
  clip-path: polygon(0 0, 100% 0, 78% 100%, 22% 100%, 22.6% calc(100% - 2px), 77.4% calc(100% - 2px), calc(100% - 2px) 2px, 2px 2px, 22.6% calc(100% - 2px), 22% 100%);
}

.c-paths-setup__keystone img {
  position: relative;
  z-index: var(--z-raised);
  width: 2.3rem;
  height: auto;
  margin-top: -0.5rem;
  filter: drop-shadow(0 0 0.5rem rgba(var(--rgb-threat), 0.6));
}

.c-paths-setup__panel {
  display: grid;
  grid-template-columns: 3rem minmax(0, 34rem) 3rem;
  gap: var(--space-5);
  align-items: center;
  justify-content: center;
  text-align: center;
}

/* Every step's text is laid out in one cell, so the panel keeps the height of the longest and nothing below jumps. */
.c-paths-setup__texts {
  display: grid;
}

.c-paths-setup__text {
  grid-area: 1 / 1;
  visibility: hidden;
}

.c-paths-setup__text.is-on {
  visibility: visible;
}

.c-paths-setup__title {
  font: 700 1.6rem/1.1 var(--font-display);
  color: var(--color-ink);
}

.c-paths-setup__body {
  margin-top: 0.35rem;
  font-size: var(--size-body-l);
  color: var(--color-ink-muted);
}

.c-paths-setup__page {
  width: 3rem;
  height: 3rem;
  border: 0;
  border-radius: 50%;
  background: var(--color-surface);
  box-shadow: inset 0 0 0 1px var(--color-line-strong);
  color: var(--color-ink);
  font-size: 1.1rem;
  cursor: pointer;
}

.c-paths-setup__page:hover:not([aria-disabled='true']) {
  box-shadow: inset 0 0 0 1px var(--color-ink);
}

.c-paths-setup__page[aria-disabled='true'] {
  opacity: 0.3;
  cursor: default;
}

/* Phones: tighter gaps so the altar still fits a phone's view, and a smaller carving, without its diamonds, that keeps to two lines a side above the board. */
@media (max-width: 47.99em) {
  .c-paths-setup__slab {
    gap: var(--space-4);
  }

  .c-paths-setup__carving {
    top: 1rem;
    gap: calc(var(--keystone-width) + 1.5rem);
    padding-inline: var(--space-3);
    font-size: 0.625rem;
    letter-spacing: 0.12em;
  }

  .c-paths-setup__carving i {
    display: none;
  }
}
</style>
