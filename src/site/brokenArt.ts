/** For an image's `error` event, or `@error.capture` on what holds several: hides the browser's broken picture and keeps its room. */
export function hideBrokenArt(event: Event) {
  if (event.target instanceof HTMLImageElement) event.target.style.visibility = 'hidden';
}
