import { nextTick, ref } from 'vue';
import type { Ref } from 'vue';

/** One open tab of `keys`, with arrow, Home and End keys, and focus following the open tab. */
export function useTabs<T extends string>(keys: readonly T[], initial: T) {
  const open = ref(initial) as Ref<T>;
  const tabEls: HTMLElement[] = [];

  const tabRef = (i: number) => (el: unknown) => {
    tabEls[i] = el as HTMLElement;
  };

  async function onKey(event: KeyboardEvent, i: number) {
    const moves: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: keys.length - 1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = (moves[event.key] + keys.length) % keys.length;
    open.value = keys[next];
    await nextTick();
    tabEls[next]?.focus();
  }

  return { open, tabRef, onKey };
}
