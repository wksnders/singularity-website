import { onBeforeUnmount, onMounted, ref } from 'vue';
import type { Ref } from 'vue';
import { useIntersection } from './useIntersection';
import { viewHeight } from './useMediaQuery';

interface Walk {
  section: Readonly<Ref<HTMLElement | null>>;
  /** Walked in, in this order: the heading, the line, the stage, the plaque. The stage's arrival rolls the line. */
  parts: () => (HTMLElement | null)[];
  stage: Readonly<Ref<HTMLElement | null>>;
  line: Readonly<Ref<HTMLElement | null>>;
  still: Readonly<Ref<boolean>>;
  /** How far the road's bricks have flowed toward the reader, in road depths. Called on scroll, not reactive, so the section does not re-render per frame. */
  onFlow: (offset: number) => void;
}

const BRICK_FLOW = 0.0011;
/* A part is in place once its top has risen to this fraction of the view from just below it. */
const ARRIVE_AT = 0.62;
const ENTER_AT = 1.02;
const PULL = 0.45;
const BOB_PX = 10;
const GAP_PX = 12;
/* The line rolls only after it has stayed on screen, grown to full size, this long, so the story line is always read first: arriving by a hash link, reloading part way down, or gliding past on the way to the prophecy. */
const ROLL_LATE_MS = 1200;
const LINE_SEEN = 0.6;

const topIn = (el: HTMLElement, root: HTMLElement) => {
  let top = 0;
  for (let n: HTMLElement | null = el; n && n !== root; n = n.offsetParent as HTMLElement | null) top += n.offsetTop;
  return top;
};

/** The walk-in of the Incursion phase section, the road's flow, and when the line under its heading rolls. Nothing runs while the section is off screen. */
export function usePhaseWalk({ section, parts, stage, line, still, onFlow }: Walk) {
  const arrived = ref(false);
  const rollReady = ref(false);
  let frame = 0;
  let onScreen = false;
  let rollLate: ReturnType<typeof setTimeout> | undefined;
  let lineSeen = false;
  let lineInPlace = false;

  const progress = (top: number, vh: number) => Math.min(1, Math.max(0, (vh * ENTER_AT - top) / (vh * (ENTER_AT - ARRIVE_AT))));

  function tick() {
    frame = 0;
    const sec = section.value;
    const stageEl = stage.value;
    if (!sec || !stageEl) return;
    const r = sec.getBoundingClientRect();
    const vh = viewHeight();
    onFlow(still.value ? 0 : Math.max(0, -r.top + vh) * BRICK_FLOW);
    arrived.value = progress(r.top + topIn(stageEl, sec), vh) >= 1;
    const lineEl = line.value;
    lineInPlace = still.value || (lineEl !== null && progress(r.top + topIn(lineEl, sec), vh) >= 1);
    armRoll();

    const els = parts().filter((p): p is HTMLElement => Boolean(p));
    if (still.value) {
      for (const p of els) p.style.transform = p.style.opacity = '';
      return;
    }
    const boxes = els.map((p) => ({ top: topIn(p, sec), h: p.offsetHeight }));
    /* Each part starts at half size, pulled toward the road's vanishing point on the section's top edge, and grows into place; it never walks into the part ahead. */
    let prevBottom = -Infinity;
    els.forEach((p, i) => {
      const { top, h } = boxes[i];
      const vy = r.top + top + h / 2;
      const e = progress(r.top + top, vh);
      const k = 1 - (1 - e) ** 2;
      const s = 0.5 + 0.5 * k;
      let ty = (r.top - vy) * (1 - s) * PULL - Math.abs(Math.sin(e * Math.PI * 4)) * BOB_PX * (1 - e);
      const vTop = vy - (h * s) / 2 + ty;
      if (vTop < prevBottom + GAP_PX) ty += prevBottom + GAP_PX - vTop;
      prevBottom = vy + (h * s) / 2 + ty;
      p.style.transform = e >= 1 ? '' : `translateY(${ty.toFixed(1)}px) scale(${s.toFixed(3)})`;
      p.style.opacity = e >= 1 ? '' : (0.2 + 0.8 * k).toFixed(3);
    });
  }

  const schedule = () => {
    if (onScreen && !frame) frame = requestAnimationFrame(tick);
  };

  function armRoll() {
    if (rollReady.value) return;
    if (lineSeen && lineInPlace) {
      rollLate ??= setTimeout(() => (rollReady.value = true), ROLL_LATE_MS);
      return;
    }
    clearTimeout(rollLate);
    rollLate = undefined;
  }

  useIntersection(section, (entry) => {
    onScreen = entry.isIntersecting;
    schedule();
  });
  useIntersection(
    line,
    (entry) => {
      lineSeen = entry.intersectionRatio >= LINE_SEEN;
      armRoll();
    },
    { threshold: [0, LINE_SEEN] },
  );

  onMounted(() => {
    addEventListener('scroll', schedule, { passive: true });
    addEventListener('resize', schedule);
  });

  onBeforeUnmount(() => {
    removeEventListener('scroll', schedule);
    removeEventListener('resize', schedule);
    cancelAnimationFrame(frame);
    clearTimeout(rollLate);
  });

  return { arrived, rollReady };
}
