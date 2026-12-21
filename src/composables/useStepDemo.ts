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

/** Only the frame clock can time each step on its own or report progress. */
type StepClock =
  | { clock?: 'interval'; stepMs: number; onProgress?: undefined }
  | { clock: 'frames'; stepMs: number | ((step: number) => number); onProgress?: (passed: number) => void };

/** Ms: a longer gap between two frames, as after a hidden tab, counts as this. */
const LONGEST_FRAME = 100;

/** `onStep` hears every change of step, Restart's and the reset's included. */
export function useStepDemo(options: {
  last: number;
  labels: StepDemoLabels;
  onStart?: () => void;
  onStep?: (step: number) => void;
  onEnd?: () => void;
} & StepClock) {
  const step = ref(0);
  const playing = ref(false);
  const finished = ref(false);
  /* Reset leaves it true, so a plaque that has opened keeps its playing height. */
  const opened = ref(false);
  let timer: ReturnType<typeof setInterval> | undefined;
  let raf = 0;
  let frameAt = 0;
  let passed = 0;

  const live = computed(() => step.value >= 1 && step.value < options.last);
  const paused = computed(() => !playing.value && live.value);

  const label = computed(() => {
    if (playing.value) return t(options.labels.pause);
    if (paused.value) return t(options.labels.resume);
    return finished.value ? t(options.labels.again) : t(options.labels.play);
  });
  const restartLabel = computed(() => t(options.labels.restart));

  const lengthOf = (at: number) => (typeof options.stepMs === 'number' ? options.stepMs : options.stepMs(at));

  function go(to: number) {
    passed = 0;
    step.value = to;
    options.onStep?.(to);
    options.onProgress?.(0);
  }

  function stop() {
    clearInterval(timer);
    timer = undefined;
    cancelAnimationFrame(raf);
    playing.value = false;
  }

  function end() {
    stop();
    finished.value = true;
    options.onEnd?.();
  }

  function advance() {
    go(step.value + 1);
    if (step.value === options.last) end();
  }

  function frame(now: number) {
    passed += Math.min(Math.max(0, now - frameAt), LONGEST_FRAME);
    frameAt = now;
    const share = passed / lengthOf(step.value);
    if (share >= 1) advance();
    else options.onProgress?.(share);
    if (playing.value) raf = requestAnimationFrame(frame);
  }

  function run() {
    playing.value = true;
    if (options.clock === 'frames') {
      frameAt = performance.now();
      raf = requestAnimationFrame(frame);
      return;
    }
    timer = setInterval(advance, lengthOf(step.value));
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

  /** Straight to a step: a playing demo plays on from it, any other waits on it paused, and the last step ends the demo. */
  function jump(to: number) {
    if (to < 1 || to > options.last) return;
    const wasPlaying = playing.value;
    stop();
    if (!live.value) options.onStart?.();
    opened.value = true;
    finished.value = false;
    go(to);
    if (to === options.last) end();
    else if (wasPlaying) run();
  }

  const next = () => jump(step.value + 1);

  /** Back to step 0 with the end kept, as after a closing caption has faded. */
  function idle() {
    go(0);
  }

  function reset() {
    stop();
    finished.value = false;
    go(0);
  }

  onBeforeUnmount(stop);

  return { step, playing, paused, finished, opened, live, label, restartLabel, toggle, restart, jump, next, idle, reset };
}
