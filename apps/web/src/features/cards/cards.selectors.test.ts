import { describe, expect, it } from 'vitest';

import {
  getCardsToReveal,
  highestSeenBounty,
} from '@/features/cards/cards.selectors';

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

describe('getCardsToReveal', () => {
  const card = (
    slug: string,
    episode: number,
    rarity: 'common' | 'uncommon' | 'rare' | 'legendary',
  ) => ({ slug, episode, rarity, characterSlug: slug, bounties: [] });
  const slugs = (from: number, to: number) => {
    const { featured, rest } = getCardsToReveal(
      [
        card('legendaria', 2, 'legendary'),
        card('comun', 3, 'common'),
        card('rara-tarde', 6, 'rare'),
        card('rara-pronto', 4, 'rare'),
        card('poco-comun', 5, 'uncommon'),
        card('comun-final', 7, 'common'),
        card('comun-pronto', 1, 'common'),
      ],
      from,
      to,
    );
    return [featured, rest].map(list => list.map(({ slug }) => slug));
  };

  it('solo trae las del tramo, sin la del episodio en el que ya estaba', () => {
    expect(slugs(3, 4)).toEqual([['rara-pronto'], []]);
    expect(slugs(4, 4)).toEqual([[], []]);
    expect(slugs(6, 2)).toEqual([[], []]);
  });

  it('separa las cinco más raras, con la mejor al final, y deja el resto aparte', () => {
    expect(slugs(0, 7)).toEqual([
      ['comun-final', 'poco-comun', 'rara-pronto', 'rara-tarde', 'legendaria'],
      ['comun', 'comun-pronto'],
    ]);
  });
});
