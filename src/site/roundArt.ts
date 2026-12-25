import { bosses, bossPainting, calebrenaTableArt, invaderArt, pathsInitiativeBack, pathsMutationBack, pathsOfTerminus, rogueAIs, roundEyes, roundHands } from '@/data/universe';
import { asset } from '@/site/links';
import type { RoundBoss } from '@/site/roundRing';

const painting = (bossId: string) => {
  const boss = bosses.find((b) => b.id === bossId);
  return boss ? bossPainting(boss.cardId, 480) : '';
};

/** The four Paths, in the setup diagram's order: the first two are Squad Omega, the last two Squad Theta. */
export const roundPaths = pathsOfTerminus.paths.map(({ bossId, face }) => ({ painting: painting(bossId), face }));

interface RoundBossArt {
  name: string;
  brand: string | null;
  painting: string;
  mutationBack: string;
  /** Everything the ring itself draws for this Incursion: a picture left out can arrive after its strike has begun. */
  drawn: string[];
}

function bossArt(id: RoundBoss, bossId: string, mutationBack: string, drawn: string[]): RoundBossArt {
  const ai = rogueAIs.find((r) => r.id === id);
  const brand = ai?.brand ?? null;
  return { name: ai?.name ?? id, brand, painting: painting(bossId), mutationBack, drawn: [...(brand ? [brand] : []), ...drawn] };
}

export const roundBosses: Record<RoundBoss, RoundBossArt> = {
  'paths-of-terminus': bossArt('paths-of-terminus', 'xr-81', pathsMutationBack, [
    ...roundPaths.map((path) => path.painting),
    pathsInitiativeBack(256),
  ]),
  calebrena: bossArt('calebrena', 'calebrena-world-builder', calebrenaTableArt.mutationBack, [painting('calebrena-world-builder'), ...roundHands]),
  invader: bossArt('invader', 'invader', invaderArt.backs.mutation, [painting('invader'), ...roundEyes]),
};

/** Resolves once an Incursion's art is ready to draw, or after `limit` ms: a slow file must not hold the ring up. */
export async function roundArtReady(boss: RoundBoss, limit: number): Promise<void> {
  const images = roundBosses[boss].drawn.map((path) => {
    const img = new Image();
    img.src = asset(path);
    return img.decode().catch(() => undefined);
  });
  await Promise.race([Promise.all(images), new Promise((resolve) => setTimeout(resolve, limit))]);
}
