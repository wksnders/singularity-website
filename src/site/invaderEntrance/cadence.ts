const SHORTEST_FRAME_MS = 1000 / 360;
/** A screen a little slower than a multiple of 60 (59.94, 119.88 Hz) counts as that multiple. */
const RATE_SLACK = 0.15;
const UNTIL_KNOWN_MS = 1000 / 60 - 2;
const GAPS = 60;
const FIRST_GAPS = 5;

/** Whether to draw a frame, so that draws keep to 60 a second. */
export function cadence(): (at: number) => boolean {
  let last = -Infinity;
  let drewLast = true;
  let drawnAt = -Infinity;
  let frameMs = 0;
  const gaps: number[] = [];
  return (at) => {
    const gap = at - last;
    last = at;
    /* Without the second test, a frame read too long stays wrong once every frame is drawn. */
    if (gap >= SHORTEST_FRAME_MS && (!drewLast || gap < frameMs * 0.75)) {
      gaps.push(gap);
      if (gaps.length > GAPS) gaps.shift();
      if (gaps.length >= FIRST_GAPS) {
        const sorted = [...gaps].sort((a, b) => a - b);
        const near = sorted.filter((g) => g < sorted[0] * 1.5);
        frameMs = near.length >= 3 ? near.reduce((a, b) => a + b, 0) / near.length : sorted[0];
      }
    }
    const every = frameMs ? Math.max(1, Math.floor(1000 / frameMs / 60 + RATE_SLACK)) : 0;
    const draw = every ? every === 1 || at - drawnAt >= (every - 0.5) * frameMs : at - drawnAt >= UNTIL_KNOWN_MS;
    drewLast = draw;
    if (draw) drawnAt = at;
    return draw;
  };
}
