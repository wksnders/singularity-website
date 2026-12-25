import { bosses, bossPainting, calebrenaTableArt, invaderArt, pathsMutationBack, pathsOfTerminus, rogueAIs } from '@/data/universe';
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
}

function bossArt(id: RoundBoss, bossId: string, mutationBack: string): RoundBossArt {
  const ai = rogueAIs.find((r) => r.id === id);
  return { name: ai?.name ?? id, brand: ai?.brand ?? null, painting: painting(bossId), mutationBack };
}

export const roundBosses: Record<RoundBoss, RoundBossArt> = {
  'paths-of-terminus': bossArt('paths-of-terminus', 'xr-81', pathsMutationBack),
  calebrena: bossArt('calebrena', 'calebrena-world-builder', calebrenaTableArt.mutationBack),
  invader: bossArt('invader', 'invader', invaderArt.backs.mutation),
};

/** The same wherever the ring shows a painting, so a drawn card reuses the file already on the table. */
export const PAINTING_SIZES = '190px';

/** Whose Initiative card each player sees drawn, as indexes into `roundPaths`. */
export const DRAWN = [3, 0, 2, 1];
