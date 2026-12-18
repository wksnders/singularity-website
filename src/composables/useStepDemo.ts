import { computed, onBeforeUnmount, ref } from 'vue';
import { t } from '@/content';

/** ui.json keys for the main button's label in each state, and for Restart. */
export interface StepDemoLabels {
  play: string;
  pause: string;
  resume: string;
  again: string;
  restart: string;
}

/** One step every `stepMs` from 1 to `last`, where `onStep` hears every change of step, Restart's and the reset's included. */
export function useStepDemo(options: {
  last: number;
  stepMs: number;
  labels: StepDemoLabels;
  onStart?: () => void;
  onStep?: (step: number) => void;
  onEnd?: () => void;
}) {
  const step = ref(0);
  const playing = ref(false);
  const finished = ref(false);
  /* Reset leaves it true, so a plaque that has opened keeps its playing height. */
  const opened = ref(false);
  let timer: ReturnType<typeof setInterval> | undefined;

  const live = computed(() => step.value >= 1 && step.value < options.last);
  const paused = computed(() => !playing.value && live.value);

  const label = computed(() => {
    if (playing.value) return t(options.labels.pause);
    if (paused.value) return t(options.labels.resume);
    return finished.value ? t(options.labels.again) : t(options.labels.play);
  });
  const restartLabel = computed(() => t(options.labels.restart));

  function go(to: number) {
    step.value = to;
    options.onStep?.(to);
  }

  function stop() {
    clearInterval(timer);
    timer = undefined;
    playing.value = false;
  }

  function run() {
    playing.value = true;
    timer = setInterval(() => {
      go(step.value + 1);
      if (step.value < options.last) return;
      stop();
      finished.value = true;
      options.onEnd?.();
    }, options.stepMs);
  }

  function toggle() {
    if (playing.value) return stop();
    if (paused.value) return run();
    options.onStart?.();
    opened.value = true;
    finished.value = false;
    go(1);
    run();
  }

  function restart() {
    stop();
    go(1);
    run();
  }

  /** Back to step 0 with the end kept, as after a closing caption has faded. */
  function idle() {
    go(0);
  }

  function reset() {
    stop();
    finished.value = false;
    go(0);
  }

  onBeforeUnmount(() => clearInterval(timer));

  return { step, playing, paused, finished, opened, live, label, restartLabel, toggle, restart, idle, reset };
}
