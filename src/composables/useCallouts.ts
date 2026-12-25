/* Names set beside a card, each with a line to a point on it. The placing writes to elements rather than state, as it can run every frame of a move. */
import { onBeforeUnmount, onMounted } from 'vue';
import type { Ref } from 'vue';

/** A point on the window, in px. */
export type Point = [number, number];

/** A part's place on a card, in fractions of the card's width and height. */
export const pointOn = (card: DOMRect, x: number, y: number): Point => [card.left + card.width * x, card.top + card.height * y];

/** A template ref into a map. It never clears an entry: a new layout's names can mount before the old ones' refs clear. */
export const into =
  <K extends string, T>(map: Partial<Record<K, T>>, id: K) =>
  (el: unknown) => {
    if (el) map[id] = el as T;
  };

interface Column<Id extends string> {
  /** Top to bottom. */
  points: { id: Id; at: Point }[];
  /** The box the lines are drawn in. */
  frame: DOMRect;
  /** What `--ly` is measured from. The frame unless given. */
  from?: DOMRect;
  /** Between one name and the next. A name's own height and a little more unless given. */
  step?: number;
  /** Keeps every name whole inside `from`, top and foot. */
  contain?: boolean;
  /** The window x where a name's line starts. */
  edge: (name: DOMRect) => number;
  /** Runs as each name is placed, with its `--ly`. */
  placed?: (id: Id, ly: number, name: DOMRect) => void;
}

const NAME_GAP = 4;

/**
 * `place` is the reader's own pass: it measures its card and calls `column` for each column of names.
 * It runs at once on mount and when the fonts are ready, and at most once a frame when `figure` or the window changes size. Everything else is the reader's to call.
 */
export function useCallouts<Id extends string>(figure: Ref<HTMLElement | null>, place: () => void) {
  const nameEls: Partial<Record<Id, HTMLElement>> = {};
  const lineEls: Partial<Record<Id, SVGPathElement>> = {};
  const dotEls: Partial<Record<Id, SVGCircleElement>> = {};

  function column({ points, frame, from = frame, step, contain = false, edge, placed }: Column<Id>): void {
    const shown = points.flatMap(({ id, at }) => {
      const name = nameEls[id];
      return name ? [{ id, at, name }] : [];
    });
    if (!shown.length) return;
    const height = step === undefined || contain ? shown[0].name.offsetHeight : 0;
    const gap = step ?? height + NAME_GAP;

    let last = contain ? height / 2 - gap : -Infinity;
    const at = shown.map(({ at: [, y] }) => (last = Math.max(y - from.top, last + gap)));
    if (contain) {
      let below = from.height - height / 2 + gap;
      for (let i = at.length - 1; i >= 0; i--) at[i] = below = Math.min(at[i], below - gap);
    }

    shown.forEach(({ id, at: [x, y], name }, i) => {
      name.style.setProperty('--ly', `${at[i]}px`);
      const box = name.getBoundingClientRect();
      const bx = edge(box) - frame.left;
      const ly = from.top - frame.top + at[i];
      const px = x - frame.left;
      const py = y - frame.top;
      lineEls[id]?.setAttribute('d', `M${bx} ${ly}H${(bx + px) / 2}L${px} ${py}`);
      dotEls[id]?.setAttribute('cx', `${px}`);
      dotEls[id]?.setAttribute('cy', `${py}`);
      placed?.(id, at[i], box);
    });
  }

  let frame = 0;
  const schedule = () => {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        place();
      });
  };

  let resize: ResizeObserver | undefined;
  onMounted(() => {
    place();
    resize = new ResizeObserver(schedule);
    if (figure.value) resize.observe(figure.value);
    /* The window can narrow while the figure keeps its width, and a reader may keep something inside the window. */
    addEventListener('resize', schedule);
    void document.fonts?.ready.then(place);
  });
  onBeforeUnmount(() => {
    resize?.disconnect();
    cancelAnimationFrame(frame);
    removeEventListener('resize', schedule);
  });

  return { nameEls, lineEls, dotEls, column, schedule };
}
