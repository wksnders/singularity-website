import { computed, onBeforeUnmount, ref } from 'vue';
import { useStepDemo } from '@/composables/useStepDemo';
import { t } from '@/content';
import { PHASE_STEPS, phaseHandName, phaseStepTitle, phaseStrongest, tokenMs } from '@/site/calebrena';
import type { Draw, PhaseStepKey } from '@/site/calebrena';

const STEP_MS = 2600;
const END = PHASE_STEPS.length + 1;
const ASSEMBLY = PHASE_STEPS.indexOf('assembly') + 1;

const keyAt = (step: number): PhaseStepKey => (step === END ? 'next' : (PHASE_STEPS[step - 1] ?? ''));

export interface PhaseCaption {
  key: string;
  text: string;
}

export interface PhaseStep {
  id: string;
  title: string;
  now: boolean;
  /** "Next turn" shows only at the end. */
  shown: boolean;
}

const k = (key: string) => `incursion.calebrena.phase.${key}`;

/** Her first-turn Incursion phase on `useStepDemo`, with Assembly's draw timed by the draw tokens read from `root`. */
export function useCalebrenaPhaseDemo(root: () => Element | null) {
  const draw = ref<Draw>('stack');
  /* Counts every step change, Restart's included, so a card that pulses in two steps running pulses again. */
  const beat = ref(0);
  let later: ReturnType<typeof setTimeout>[] = [];

  function cancelDraw() {
    later.forEach(clearTimeout);
    later = [];
  }

  function onStep(step: number) {
    cancelDraw();
    beat.value += 1;
    if (step !== ASSEMBLY) {
      draw.value = step > ASSEMBLY ? 'landed' : 'stack';
      return;
    }
    const el = root() ?? document.documentElement;
    const leave = tokenMs(el, '--dur-cal-draw-leave');
    const land = leave + tokenMs(el, '--dur-cal-draw-flight') + tokenMs(el, '--dur-cal-draw-rest');
    /* tokenMs reads 0 under reduced motion, where the Hand is simply in its slot. */
    if (!land) {
      draw.value = 'landed';
      return;
    }
    /* Pause leaves a draw already under way to finish, so a paused table shows the Hand settled rather than in the air. */
    draw.value = 'lift';
    later = [setTimeout(() => (draw.value = 'flight'), leave), setTimeout(() => (draw.value = 'landed'), land)];
  }

  const demo = useStepDemo({
    last: END,
    stepMs: STEP_MS,
    labels: { play: k('play'), pause: k('pause'), resume: k('resume'), again: k('again'), restart: k('restart') },
    onStep,
  });

  const captionAt = (step: number): PhaseCaption => {
    const key = keyAt(step);
    return { key, text: t(k(`captions.${key}`), { hand: phaseHandName, character: phaseStrongest?.name ?? '' }) };
  };

  const stepKey = computed(() => keyAt(demo.step.value));
  const caption = computed(() => (demo.step.value < 1 ? null : captionAt(demo.step.value)));
  const sizers = computed(() => Array.from({ length: END }, (_, i) => captionAt(i + 1)));
  const spoken = computed(() => caption.value?.text ?? '');

  const readout = computed<PhaseStep[]>(() => {
    const at = demo.step.value;
    return [
      ...PHASE_STEPS.map((key, i) => ({ id: key, title: phaseStepTitle(key) ?? '', now: at === i + 1, shown: true })),
      { id: 'next', title: t(k('next')), now: at === END, shown: at === END },
    ];
  });

  onBeforeUnmount(cancelDraw);

  return { ...demo, draw, beat, stepKey, caption, sizers, spoken, readout };
}
