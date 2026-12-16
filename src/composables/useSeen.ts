import { useIntersection } from './useIntersection';
import type { Ref } from 'vue';

/** Calls `onSeen` once, the first time `threshold` of `target` is on screen. */
export function useSeen(target: Readonly<Ref<Element | null>>, onSeen: () => void, threshold = 0.35) {
  const { stop } = useIntersection(target, (entry) => {
    if (!entry.isIntersecting) return;
    stop();
    onSeen();
  }, { threshold });
}
