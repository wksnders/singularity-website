export interface PileCopy {
  root: HTMLElement;
  stage: HTMLElement;
  stack: HTMLElement;
  monitors: Map<string, { el: HTMLElement; glass: HTMLElement | null }>;
  watchers: HTMLElement[];
  /** The live pile's watchers, in the same order. */
  liveWatchers: HTMLElement[];
  /** Shows a hidden part of the live pile until the copy is restored. */
  keep: (el: HTMLElement | undefined) => void;
  mist: HTMLElement | null;
  veil: HTMLElement | null;
  /** Window px per stage unit. */
  unit: number;
  restore: () => void;
}

/* Shown only on hover or mid-animation, so read off the live pile. */
const FROZEN: [string, string[]][] = [
  ['.c-pile__stack', ['filter']],
  ['.c-pile__mist', ['opacity', 'transform', 'translate']],
  ['.c-pile__watcher', ['filter', 'opacity']],
  ['.c-pile__pic', ['transform', 'filter']],
  ['.c-pile__lit', ['opacity', 'transform']],
  ['.c-pile__look', ['opacity', 'transform']],
  ['.c-pile__prompt span', ['display', 'color']],
  ['.c-pile__prompt', ['color']],
  ['.c-pile__mon', ['filter']],
  ['.c-pile__glass', ['filter']],
];

export function copyPile(pile: HTMLElement, stage: HTMLElement): PileCopy {
  const box = pile.getBoundingClientRect();
  const root = pile.cloneNode(true) as HTMLElement;
  /* Live and copied parts pair by position, so this runs before the copy is pruned. */
  for (const [selector, properties] of FROZEN) {
    const live = [...pile.querySelectorAll<HTMLElement>(selector)];
    const copies = [...root.querySelectorAll<HTMLElement>(selector)];
    live.forEach((el, i) => {
      const copy = copies[i];
      if (!copy) return;
      const style = getComputedStyle(el);
      for (const property of properties) copy.style.setProperty(property, style.getPropertyValue(property));
    });
  }

  root.querySelectorAll('.c-pile__link, .l-sr-only, .c-pile__shadow, .c-pile__veil, .c-pile__burst').forEach((el) => el.remove());
  root.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  root.classList.add('c-pile--copy');
  root.setAttribute('aria-hidden', 'true');

  Object.assign(root.style, { position: 'absolute', left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, margin: '0' });
  stage.append(root);

  const stageEl = root.querySelector('.c-pile__stage') as HTMLElement;
  const stageBox = stageEl.getBoundingClientRect();
  /* Stage widths in units: 350 when stacked (taller than wide), else 1080. */
  const unit = stageBox.width / (stageBox.height > stageBox.width ? 350 : 1080);
  const monitors = new Map<string, { el: HTMLElement; glass: HTMLElement | null }>();
  for (const el of root.querySelectorAll<HTMLElement>('.c-pile__mon')) {
    const id = el.dataset.monitor;
    if (id) monitors.set(id, { el, glass: el.querySelector('.c-pile__glass') });
  }

  const hidden = pile.style.visibility;
  pile.style.visibility = 'hidden';
  const kept = [...pile.querySelectorAll<HTMLElement>('.c-pile__shadow, .c-pile__veil')];
  for (const el of kept) el.style.visibility = 'visible';
  const veil = pile.querySelector<HTMLElement>('.c-pile__veil');
  return {
    root,
    stage: stageEl,
    stack: root.querySelector('.c-pile__stack') as HTMLElement,
    monitors,
    watchers: [...root.querySelectorAll<HTMLElement>('.c-pile__watcher')],
    liveWatchers: [...pile.querySelectorAll<HTMLElement>('.c-pile__watcher')],
    keep: (el) => {
      if (!el) return;
      el.style.visibility = 'visible';
      kept.push(el);
    },
    mist: root.querySelector('.c-pile__mist'),
    veil,
    unit,
    restore: () => {
      root.remove();
      for (const el of kept) el.style.removeProperty('visibility');
      if (veil) veil.style.removeProperty('opacity');
      if (pile.isConnected) pile.style.visibility = hidden;
    },
  };
}
