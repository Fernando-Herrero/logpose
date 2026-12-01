import { describe, expect, it } from 'vitest';

import { getPirateRank } from '@/features/profile/profile.constants';

describe('getPirateRank', () => {
  // Extremos del primer tramo, inicio de Marinero y Pirata, y los dos últimos niveles.
  it.each([
    [1, 'cabin_boy'],
    [9, 'cabin_boy'],
    [10, 'sailor'],
    [25, 'pirate'],
    [97, 'emperor'],
    [98, 'pirate_king'],
  ])('el nivel %i es %s', (level, expected) => {
    expect(getPirateRank(level)).toBe(expected);
  });
});
