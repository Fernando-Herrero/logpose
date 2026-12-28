import * as z from 'zod/v4';

export const cardRaritySchema = z.enum([
  'common',
  'uncommon',
  'rare',
  'legendary',
]);

export const cardSchema = z.object({
  slug: z.string(),
  characterSlug: z.string(),
  rarity: cardRaritySchema,
  episode: z.number().int().positive(),
  /** Las del personaje, con el episodio desde el que se enseñan. Sin cifra si la serie no la dice. */
  bounties: z.array(
    z.object({
      amount: z.number().int().nonnegative().nullable(),
      episode: z.number().int().positive(),
    }),
  ),
});
