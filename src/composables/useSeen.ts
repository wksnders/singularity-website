import { useIntersection } from './useIntersection';
import type { Ref } from 'vue';

/** Calls `onSeen` once, the first time `threshold` of `target` is on screen, or within `rootMargin` of it. */
export function useSeen(target: Readonly<Ref<Element | null>>, onSeen: () => void, threshold = 0.35, rootMargin?: string) {
  const { stop } = useIntersection(target, (entry) => {
    if (!entry.isIntersecting) return;
    stop();
    onSeen();
  }, { threshold, rootMargin });
}
