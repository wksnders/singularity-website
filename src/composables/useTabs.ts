import { nextTick, ref } from 'vue';
import type { Ref } from 'vue';

/** One open tab of `keys`, with arrow, Home and End keys, and focus following the open tab; `upDown` adds Up and Down as Left and Right, for tabs that wrap onto rows. */
export function useTabs<T extends string>(keys: readonly T[], initial: T, { upDown = false } = {}) {
  const open = ref(initial) as Ref<T>;
  const tabEls: HTMLElement[] = [];

  const tabRef = (i: number) => (el: unknown) => {
    tabEls[i] = el as HTMLElement;
  };

  async function onKey(event: KeyboardEvent, i: number) {
    const moves: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: keys.length - 1, ...(upDown ? { ArrowDown: i + 1, ArrowUp: i - 1 } : {}) };
    if (!(event.key in moves)) return;
    event.preventDefault();
    const next = (moves[event.key] + keys.length) % keys.length;
    open.value = keys[next];
    await nextTick();
    tabEls[next]?.focus();
  }

  return { open, tabRef, onKey };
}
