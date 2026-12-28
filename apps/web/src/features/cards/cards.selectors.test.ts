import { describe, expect, it } from 'vitest';

import { highestSeenBounty } from '@/features/cards/cards.selectors';

const kaido = [
  { amount: 70_000_000, episode: 1076 },
  { amount: 4_611_100_000, episode: 958 },
];

describe('highestSeenBounty', () => {
  it('no adelanta una recompensa que el usuario no ha visto', () => {
    expect(highestSeenBounty(kaido, 957)).toBeUndefined();
  });

  it('se queda con la más alta aunque después se cuente una antigua', () => {
    expect(highestSeenBounty(kaido, 1100)?.amount).toBe(4_611_100_000);
  });
});
