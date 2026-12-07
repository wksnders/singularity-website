import { getCollection } from '@/content';
import { bosses, pathsCardFace, pathsOfTerminus } from '@/data/universe';

export interface PathView {
  id: string;
  /** The Path's printed card ID, e.g. TI-003X-EN. */
  cardId: string;
  name: string;
  epithet: string;
  flavour: string;
  painting: string;
  paintingAlt: string;
  card: string;
  face: { x: number; y: number };
  tierOne: { name: string; card: string };
}

/* A Path whose boss lacks its painting or card art is left out here, and every Path list on the page (deal, board columns, send-off wall) is then one short. */
export const paths: PathView[] = pathsOfTerminus.paths.flatMap((entry) => {
  const boss = bosses.find((b) => b.id === entry.bossId);
  if (!boss?.art.src || !boss.cardArt.src) return [];
  return [{
    id: boss.id,
    cardId: boss.cardId,
    name: boss.name,
    epithet: boss.epithet,
    flavour: boss.flavour,
    painting: boss.art.src,
    paintingAlt: boss.art.alt,
    card: boss.cardArt.src,
    face: entry.face,
    tierOne: { name: entry.tierOne.name, card: pathsCardFace(entry.tierOne.cardId, 416) },
  }];
});

export const pathById = (id: string) => paths.find((p) => p.id === id) ?? null;

/** Two squads of two; the first is Squad Omega, the second Squad Theta. */
export type SquadDeal = [string[], string[]];

/** The deal printed on the setup diagram: true only while `pathsOfTerminus.paths` is in the diagram's left-to-right order. */
export const printedDeal = (): SquadDeal => [paths.slice(0, 2).map((p) => p.id), paths.slice(2).map((p) => p.id)];

/** A new deal that always puts at least one Path in another place, so the reshuffle never looks like it did nothing. */
export function shuffledDeal(current: SquadDeal): SquadDeal {
  const before = current.flat().join();
  const ids = paths.map((p) => p.id);
  do {
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
  } while (ids.join() === before);
  return [ids.slice(0, 2), ids.slice(2)];
}

/** Splits a translated string around one `{slot}` so the template can style what goes in it. Every translation must keep the slot exactly once. */
export function slotted(text: string, slot: string): [string, string] {
  const at = text.indexOf(`{${slot}}`);
  return at < 0 ? [text, ''] : [text.slice(0, at), text.slice(at + slot.length + 2)];
}

export interface PathsRule {
  id: string;
  kind: 'setup' | 'phase' | 'term' | 'case';
  title: string;
  body: string;
}

export const pathsRules = (kind: PathsRule['kind']) => getCollection<PathsRule>('paths-rules').filter((rule) => rule.kind === kind);

export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

/** One radial tick of a ring of `count` ticks centred on 0,0, tick 0 at the top, from radius `inner` out to `outer`, as SVG path data. */
export function tickPath(k: number, count: number, inner: number, outer: number) {
  const a = (2 * Math.PI * k) / count;
  const x = Math.sin(a);
  const y = -Math.cos(a);
  return `M${(inner * x).toFixed(2)} ${(inner * y).toFixed(2)}L${(outer * x).toFixed(2)} ${(outer * y).toFixed(2)}`;
}
