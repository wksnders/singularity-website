/* The round played on the Incursions page's ring. `at` counts steps from 0, five to a player; at rest it shows player 1 just struck. */
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { Ref } from 'vue';
import { useMediaQuery } from '@/composables/useMediaQuery';
import { useStepDemo } from '@/composables/useStepDemo';
import { twoFrames } from '@/site/glide';
import { ACTIVATION, phaseAt, STEPS, STRIKE } from '@/site/roundRing';
import type { RoundBoss } from '@/site/roundRing';
import { tokenMs } from '@/site/tokens';

const strikes = (at: number) => phaseAt(at) === STRIKE;

const k = (key: string) => `incursions.round.${key}`;

export function useRoundDemo({ players, boss, away, intoView, artReady }: {
  players: Readonly<Ref<number>>;
  boss: Readonly<Ref<RoundBoss>>;
  /** Too little of the ring is on screen to follow it. */
  away: Readonly<Ref<boolean>>;
  /** Brings the ring into view; false if the reader took the scroll back and left it out of view. */
  intoView: () => Promise<boolean>;
  artReady: () => Promise<void>;
}) {
  /* Real lengths under reduced motion too, unlike site/calebrena's tokenMs, or the round would flash past. */
  let quietMs = 0;
  let activationMs = 0;
  let strikeMs: Record<RoundBoss, number> = { 'paths-of-terminus': 0, calebrena: 0, invader: 0 };
  onMounted(() => {
    quietMs = tokenMs('--dur-round-quiet');
    activationMs = tokenMs('--dur-round-activation');
    strikeMs = {
      'paths-of-terminus': tokenMs('--dur-round-paths'),
      calebrena: tokenMs('--dur-round-calebrena'),
      invader: tokenMs('--dur-round-invader'),
    };
  });

  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  /** How much of an Activation has passed, 0 to 1. It stays at 0 where no progress is shown (the other steps, and reduced motion), so nothing draws each frame. */
  const passed = ref(0);

  const demo = useStepDemo({
    get last() {
      return players.value * STEPS;
    },
    labels: { play: k('play'), pause: k('pause'), resume: k('resume'), again: k('again'), restart: k('restart') },
    clock: 'frames',
    stepMs: (step) => (strikes(step - 1) ? strikeMs[boss.value] : phaseAt(step - 1) === ACTIVATION ? activationMs : quietMs),
    onProgress: (share) => {
      passed.value = !still.value && phaseAt(at.value) === ACTIVATION ? share : 0;
    },
  });

  /* Shows the step before a strike: a strike is transitions set off by a class, and a ring just drawn afresh has nothing to move from. */
  const calm = ref(false);
  /** Goes up whenever the ring must be drawn afresh, so old marks go at once instead of playing backwards. */
  const drawing = ref(0);
  const settled = computed(() => (demo.step.value === 0 ? STRIKE : demo.step.value - 1));
  const at = computed(() => settled.value - (calm.value ? 1 : 0));

  /* A press outranks whatever an earlier one still waits for. */
  let press = 0;
  function begin(): () => boolean {
    calm.value = false;
    const mine = ++press;
    return () => mine === press;
  }

  function pause() {
    if (demo.playing.value) demo.toggle();
  }

  async function strike(current: () => boolean) {
    await twoFrames();
    if (current()) calm.value = false;
  }

  async function toggle() {
    const current = begin();
    if (demo.playing.value) return pause();
    if (demo.paused.value) {
      if ((await intoView()) && current()) demo.toggle();
      return;
    }
    drawing.value++;
    demo.toggle();
    if (!(await intoView()) && current()) pause();
  }

  async function jump(to: number) {
    const current = begin();
    pause();
    await intoView();
    if (!current()) return;
    drawing.value++;
    calm.value = strikes(to);
    demo.jump(to + 1);
    if (calm.value) await strike(current);
  }

  /** The same step of another player's turn. */
  const turnTo = (player: number) => jump(player * STEPS + phaseAt(settled.value));

  watch([players, boss], async () => {
    const current = begin();
    demo.reset();
    drawing.value++;
    calm.value = true;
    await Promise.all([intoView(), artReady()]);
    if (current()) await strike(current);
  });

  watch(away, (gone) => {
    if (gone) pause();
  });

  onBeforeUnmount(() => press++);

  return { at, passed, drawing, playing: demo.playing, label: demo.label, toggle, jump, turnTo };
}
