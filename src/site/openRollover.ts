/* One rollover open at a time, across the page. */
let closeOpen: (() => void) | null = null;

export function claimRollover(close: () => void): void {
  if (closeOpen !== close) closeOpen?.();
  closeOpen = close;
}

export function releaseRollover(close: () => void): void {
  if (closeOpen === close) closeOpen = null;
}
