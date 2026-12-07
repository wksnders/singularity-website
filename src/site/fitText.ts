/** Shrinks `el`'s font size, from its stylesheet size, until `measure()`'s needed width fits its room; never grows it. Call again on resize and once fonts load. */
export function shrinkToFit(el: HTMLElement, measure: () => { needed: number; room: number }) {
  el.style.fontSize = '';
  const { needed, room } = measure();
  if (room > 0 && needed > room) el.style.fontSize = `${((parseFloat(getComputedStyle(el).fontSize) * room) / needed) * 0.98}px`;
}
