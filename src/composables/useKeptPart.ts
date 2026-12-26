/* The part of a card that is chosen, if any yet, and another that shows in its place while it is pointed at or its name is focused. */
import { computed, ref } from 'vue';
import type { Ref } from 'vue';
import type { TermState } from '@/components/molecules/LearnTerm.vue';
import { slotOf } from '@/site/learnReader';
import type { PartId, PartSlot } from '@/site/learnReader';

/** `names` are the parts in the order they are read, `els` their buttons, and `words` the box of sentences. */
export function useKeptPart(names: PartId[], first: PartSlot | null, els: Partial<Record<PartId, HTMLElement>>, words: Ref<HTMLElement | null>) {
  const kept = ref<PartSlot | null>(first);
  const peek = ref<PartSlot | null>(null);
  const focused = ref<PartId | null>(null);
  const shown = computed(() => peek.value ?? kept.value);
  /** A rollover in the sentence is pressed open, so pointing must not swap the sentence away from under it. */
  let held = false;

  /* The names are one Tab stop, with arrow keys between them, so that Tab goes from a name into its own sentence and not on to the next name. */
  const stop = computed(() => focused.value ?? names.find((id) => slotOf(id) === kept.value) ?? names[0]);

  function pick(slot: PartSlot): void {
    kept.value = slot;
    peek.value = null;
  }

  /* Nor may it hide a word the keyboard is on. Not plain :focus: a word pressed by mouse keeps that, and pointing must still work. */
  const reading = () => held || Boolean(words.value?.querySelector(':focus-visible'));

  function enter(event: PointerEvent, slot: PartSlot): void {
    if (event.pointerType === 'mouse' && !reading()) peek.value = slot;
  }

  function leave(slot: PartSlot): void {
    if (peek.value === slot) peek.value = focused.value && slotOf(focused.value);
  }

  function focus(id: PartId): void {
    focused.value = id;
    peek.value = slotOf(id);
  }

  /* Focus can go from a name into a sentence that is only peeked at, whether by that name or by the pointer, so the part showing is kept, or the focus would land on something hidden. */
  function blur(event: FocusEvent, id: PartId): void {
    if (focused.value === id) focused.value = null;
    const inside = words.value?.contains(event.relatedTarget as Node | null);
    if (inside) kept.value = shown.value;
    if (inside || peek.value === slotOf(id)) peek.value = null;
  }

  function move(event: KeyboardEvent, id: PartId): void {
    const at = names.indexOf(id);
    const moves: Record<string, number> = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: names.length - 1 };
    if (!(event.key in moves)) return;
    event.preventDefault();
    els[names[(moves[event.key] + names.length) % names.length]]?.focus();
  }

  /** Everything a part's name needs, whichever layout draws it. */
  const nameOf = (id: PartId) => ({
    type: 'button' as const,
    class: ['c-read__name', { 'is-on': shown.value === slotOf(id) }],
    tabindex: stop.value === id ? 0 : -1,
    'aria-current': kept.value === slotOf(id) ? ('true' as const) : undefined,
    onClick: () => pick(slotOf(id)),
    onPointerenter: (event: PointerEvent) => enter(event, slotOf(id)),
    onPointerleave: () => leave(slotOf(id)),
    onFocus: () => focus(id),
    onBlur: (event: FocusEvent) => blur(event, id),
    onKeydown: (event: KeyboardEvent) => move(event, id),
  });

  const hold = (state: TermState) => {
    held = state.open && state.pinned;
  };

  return { shown, pick, enter, leave, nameOf, hold };
}
