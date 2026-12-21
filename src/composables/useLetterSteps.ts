import { onBeforeUnmount } from 'vue';
import type { Ref } from 'vue';
import { useIntersection } from '@/composables/useIntersection';

/** Calls `step` every `stepMs` from `start` until it returns false, waiting while `target` is off screen. */
export function useLetterSteps(target: Readonly<Ref<Element | null>>, stepMs: number, step: () => boolean) {
  let raf = 0;
  let nextAt = 0;
  let wanted = false;
  let onScreen = false;

  function frame(now: number) {
    raf = 0;
    while (wanted && now >= nextAt) {
      nextAt += stepMs;
      wanted = step();
    }
    run();
  }

  function run() {
    if (wanted && onScreen && !raf) raf = requestAnimationFrame(frame);
  }

  /** `waitMs` holds the first step back. */
  function start(waitMs = 0) {
    wanted = true;
    nextAt = performance.now() + waitMs;
    run();
  }

  function stop() {
    wanted = false;
    cancelAnimationFrame(raf);
    raf = 0;
  }

  useIntersection(target, (entry) => {
    onScreen = entry.isIntersecting;
    nextAt = Math.max(nextAt, performance.now());
    run();
  });

  onBeforeUnmount(stop);

  return { start, stop, running: () => wanted };
}
