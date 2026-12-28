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
});
