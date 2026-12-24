import { computed, onBeforeUnmount, ref } from 'vue';
import { prefersReducedMotion } from '@/composables/useMediaQuery';
import { useStepDemo } from '@/composables/useStepDemo';
import { t } from '@/content';
import { characterById, invaderArt } from '@/data/universe';
import { INVADER_DEMO_STEPS, INVADER_PHASES, demoCaptionKey, demoStepOf, invaderMotion, invaderPhaseTitle } from '@/site/invader';

const END = INVADER_DEMO_STEPS.length;
const ERADICATION = demoStepOf('eradication');
/** Who his first Invade attaches to: the captions call them your lowest-health active character. */
export const INVADED = characterById('kodama');

const k = (key: string) => `incursion.invader.phase.${key}`;
const readingMs = (text: string) =>
  Math.max(invaderMotion.demoStepMs, invaderMotion.demoReadMs + text.split(/\s+/).length * invaderMotion.demoWordMs);

export interface InvaderCaption {
  key: string;
  text: string;
}

export interface InvaderReadoutStep {
  id: string;
  title: string;
  now: boolean;
  /** False for "Next turn" until the end. */
  shown: boolean;
}

/** Invader's first-turn Incursion phase on `useStepDemo`. `onProgress` hears how much of the step has passed, 0 to 1. */
export function useInvaderPhaseDemo(deconstructors: () => number, onProgress: (passed: number) => void) {
  /* Initialize's RAM has refreshed, and Eradication's card has come forward. */
  const filled = ref(false);
  const zoomed = ref(false);
  let later: ReturnType<typeof setTimeout> | undefined;

  function onStep(step: number) {
    clearTimeout(later);
    const still = prefersReducedMotion();
    filled.value = step > 1 || (step === 1 && still);
    zoomed.value = still && step === ERADICATION;
    if (still) return;
    if (step === 1) later = setTimeout(() => (filled.value = true), invaderMotion.demoFillWaitMs);
    if (step === ERADICATION) later = setTimeout(() => (zoomed.value = true), invaderMotion.demoZoomWaitMs);
  }

  const demo = useStepDemo({
    last: END,
    stepMs: (step) => (step === ERADICATION ? invaderMotion.demoEradicationMs : readingMs(sizers.value[step].text)),
    clock: 'frames',
    labels: { play: k('play'), pause: k('pause'), resume: k('resume'), again: k('again'), restart: k('restart') },
    onStep,
    onProgress,
  });

  const captionAt = (step: number): InvaderCaption => {
    if (step < 1) return { key: 'watch', text: t(k('watch')) };
    const key = demoCaptionKey(INVADER_DEMO_STEPS[step - 1], deconstructors());
    return { key, text: t(k(`captions.${key}`), { character: INVADED?.name ?? '', program: invaderArt.programs.tethers.name }) };
  };

  const caption = computed(() => captionAt(demo.step.value));
  const sizers = computed(() => Array.from({ length: END + 1 }, (_, i) => captionAt(i)));
  const spoken = computed(() => (demo.step.value > 0 ? caption.value.text : ''));

  const readout = computed<InvaderReadoutStep[]>(() => {
    const at = demo.step.value;
    return [
      ...INVADER_PHASES.map((phase, i) => ({ id: phase, title: invaderPhaseTitle(phase), now: at === i + 1, shown: true })),
      { id: 'next', title: t(k('next')), now: at === END, shown: at === END },
    ];
  });

  onBeforeUnmount(() => clearTimeout(later));

  return { ...demo, filled, zoomed, caption, sizers, spoken, readout };
}
