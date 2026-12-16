import { computed, ref } from 'vue';

/** Which of a list of `<details>` are open, kept in step with each one's toggle, so one control can open or close them all. */
export function useAllOpen(ids: () => string[]) {
  const openIds = ref(new Set<string>());
  const allOpen = computed(() => ids().every((id) => openIds.value.has(id)));

  function onToggle(id: string, event: Event) {
    const next = new Set(openIds.value);
    if ((event.target as HTMLDetailsElement).open) next.add(id);
    else next.delete(id);
    openIds.value = next;
  }

  function toggleAll() {
    openIds.value = allOpen.value ? new Set() : new Set(ids());
  }

  return { openIds, allOpen, onToggle, toggleAll };
}
