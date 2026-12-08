import { computed, onBeforeUnmount, ref, watch } from 'vue';
import type { Ref } from 'vue';
import { t } from '@/content';
import { pathById, paths, pathsRules, slotted } from '@/site/paths';
import type { SquadDeal } from '@/site/paths';

const SQUAD_KEYS = ['omega', 'theta'] as const;

const STEP_MS = 1900;
/* The closing caption stays for its reading time (about 250 words a minute, never under 1.5s) plus 3s, then fades. */
const MS_PER_WORD = 240;
const MIN_READ_MS = 1500;
const LINGER_MS = 3000;
const FADE_MS = 400;
/* One entry per 'phase' row of paths-rules.json, in order: the demo step each read-out label stands for. Both activations sit under Activate. */
const READOUT_STEPS = [1, 2, 3, 5, 6, 7];

/** One caption per demo step, in order: its key under `incursion.paths.fight.captions`, which Path in the activation order it names (null: none), and the muted sentence after it. */
const CAPTIONS: { key: string; actor: 0 | 1 | null; aside?: string }[] = [
  { key: 'assault', actor: 0, aside: 'assaultAside' },
  { key: 'initialize', actor: null },
  { key: 'first', actor: 0 },
  { key: 'second', actor: 1 },
  { key: 'update', actor: null },
  { key: 'crash', actor: null, aside: 'crashAside' },
  { key: 'ready', actor: null },
];

const LAST_STEP = CAPTIONS.length;

export interface Caption {
  key: string;
  before: string;
  path: string;
  after: string;
  aside: string;
}

export const squadName = (i: number) => t(`incursion.paths.squads.${SQUAD_KEYS[i]}`);

/** The Incursion phase demo: one step every STEP_MS from the Assault deck's draw to Ready. Pause holds the step; Play resumes it; Restart replays the same draw from its first step. */
export function usePhaseDemo(deal: Readonly<Ref<SquadDeal>>) {
  const step = ref(0);
  const drawn = ref<string | null>(null);
  const playing = ref(false);
  const finished = ref(false);
  const fading = ref(false);
  /* Becomes true on the first Play and stays: the plaque then keeps the height of a playing phase, so it never shrinks under the reader without input. */
  const opened = ref(false);
  let timer: ReturnType<typeof setInterval> | undefined;
  let settle: ReturnType<typeof setTimeout> | undefined;

  const live = computed(() => step.value >= 1 && step.value < LAST_STEP);
  const paused = computed(() => !playing.value && live.value);
  const priority = computed(() => (drawn.value ? deal.value.findIndex((squad) => squad.includes(drawn.value as string)) : -1));
  const order = computed(() => {
    const d = drawn.value;
    if (!d || priority.value < 0) return [];
    return [d, ...deal.value[priority.value].filter((id) => id !== d)];
  });

  const readout = computed(() => {
    const at = step.value === 4 ? 3 : step.value;
    return pathsRules('phase').map((row, i) => {
      const n = READOUT_STEPS[i];
      return { id: row.id, title: row.title, now: n === at, done: step.value > 0 && n < at };
    });
  });

  const captionFor = (s: number, names: { path: (i: number) => string; program: (i: number) => string; squad: string }): Caption => {
    const { key, actor, aside } = CAPTIONS[s - 1];
    const vars = { squad: names.squad, program: actor === null ? '' : names.program(actor) };
    const [before, after] = slotted(t(`incursion.paths.fight.captions.${key}`, vars), 'path');
    return { key, before, path: actor === null ? '' : names.path(actor), after, aside: aside ? t(`incursion.paths.fight.captions.${aside}`) : '' };
  };

  const caption = computed<Caption | null>(() =>
    step.value < 1
      ? null
      : captionFor(step.value, {
          path: (i) => pathById(order.value[i] ?? '')?.name ?? '',
          program: (i) => pathById(order.value[i] ?? '')?.tierOne.name ?? '',
          squad: priority.value >= 0 ? squadName(priority.value) : '',
        }),
  );

  /** Every caption with the longest names filled in, laid out invisibly so the caption box keeps one height whatever is drawn. */
  const sizers = computed(() => {
    const longest = (list: string[]) => list.reduce((a, b) => (b.length > a.length ? b : a), '');
    const names = {
      path: () => longest(paths.map((p) => p.name)),
      program: () => longest(paths.map((p) => p.tierOne.name)),
      squad: longest(SQUAD_KEYS.map((_, i) => squadName(i))),
    };
    return Array.from({ length: LAST_STEP }, (_, i) => captionFor(i + 1, names));
  });

  const spoken = computed(() => {
    const c = caption.value;
    return c ? `${c.before}${c.path}${c.after}${c.aside ? ` ${c.aside}` : ''}` : '';
  });

  const label = computed(() => {
    if (playing.value) return t('incursion.paths.fight.pause');
    if (paused.value) return t('incursion.paths.fight.resume');
    return finished.value ? t('incursion.paths.fight.again') : t('incursion.paths.fight.play');
  });

  function stopTimer() {
    clearInterval(timer);
    timer = undefined;
    playing.value = false;
  }

  function settleLater() {
    clearTimeout(settle);
    const words = spoken.value.trim().split(/\s+/).length;
    settle = setTimeout(() => {
      fading.value = true;
      settle = setTimeout(() => {
        fading.value = false;
        step.value = 0;
      }, FADE_MS);
    }, Math.max(MIN_READ_MS, words * MS_PER_WORD) + LINGER_MS);
  }

  function run() {
    playing.value = true;
    timer = setInterval(() => {
      step.value += 1;
      if (step.value < LAST_STEP) return;
      stopTimer();
      finished.value = true;
      settleLater();
    }, STEP_MS);
  }

  /** Play, Pause or Resume, by state. Play after the end, or during the closing wait, starts a new phase. */
  function toggle() {
    if (playing.value) return stopTimer();
    if (paused.value) return run();
    clearTimeout(settle);
    fading.value = false;
    opened.value = true;
    finished.value = false;
    drawn.value = paths[Math.floor(Math.random() * paths.length)].id;
    step.value = 1;
    run();
  }

  function restart() {
    stopTimer();
    step.value = 1;
    run();
  }

  function reset() {
    clearTimeout(settle);
    stopTimer();
    fading.value = false;
    finished.value = false;
    drawn.value = null;
    step.value = 0;
  }

  watch(deal, reset);

  onBeforeUnmount(() => {
    clearInterval(timer);
    clearTimeout(settle);
  });

  return { step, drawn, playing, paused, finished, fading, opened, live, priority, order, readout, caption, sizers, spoken, label, toggle, restart };
}
