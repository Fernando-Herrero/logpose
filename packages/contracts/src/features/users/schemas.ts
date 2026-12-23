import * as z from 'zod/v4';

import { mongoIdSchema } from '../../common/id.schemas.js';
import { postPageQuerySchema } from '../../common/post.schemas.js';
import {
  accessibilityPreferencesSchema,
  notificationPreferencesSchema,
  seriePreferencesSchema,
  sessionUserSchema,
  timelinePreferencesSchema,
  updateUserSchema,
  userIdParamsSchema,
  userProfileSchema,
  userSummarySchema,
} from '../../common/user.schemas.js';

/** Un contador cuya pestaña oculta `privacy` al viewer no viene. */
export const userStatsSchema = z.object({
  myPosts: z.number().optional(),
  likedPosts: z.number().optional(),
  bookmarkedPosts: z.number().optional(),
  commentedPosts: z.number().optional(),
  totalComments: z.number().optional(),
  /** Los mismos que lista `getFollowers`/`getFollowing` a ese viewer. */
  followersCount: z.number(),
  followingCount: z.number(),
});

export const userRankingEntrySchema = z.object({
  _id: z.string(),
  username: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  avatar: z.string().optional(),
  displayName: z.string().optional(),
  verified: z.boolean(),
  experience: z.number(),
});

/**
 * `full` para uno mismo y el admin, `public` para el resto (ADR 0006), y
 * `suspended`, solo con quién es, para el resto si la cuenta está suspendida.
 */
export const userByIdOutputSchema = z.discriminatedUnion('access', [
  sessionUserSchema.extend({ access: z.literal('full') }),
  userProfileSchema.extend({ access: z.literal('public') }),
  userProfileSchema
    .pick({ _id: true, username: true })
    .extend({ access: z.literal('suspended') }),
]);

export const deleteUserOutputSchema = z.object({
  ok: z.literal(true),
  removed: sessionUserSchema,
});

/** Salida de verify/unverify: devuelve el usuario ya actualizado para refrescar la sesión. */
export const verifyUserOutputSchema = z.object({
  ok: z.literal(true),
  user: sessionUserSchema,
});

/** Solo los ajustes que cambian: la API escribe esos campos y deja el resto como esté guardado. */
export const updatePreferencesSchema = z
  .object({
    notifications: notificationPreferencesSchema.partial().optional(),
    timeline: timelinePreferencesSchema.partial().optional(),
    accessibility: accessibilityPreferencesSchema.partial().optional(),
    serie: seriePreferencesSchema.partial().optional(),
  })
  .strict()
  .refine(data => Object.keys(data).length > 0, {
    message: 'At least one preferences group is required',
  });

export const userPostPageInputSchema = userIdParamsSchema.extend({
  query: postPageQuerySchema,
});

export const updatePreferencesInputSchema = userIdParamsSchema.extend({
  body: updatePreferencesSchema,
});

export const updateUserInputSchema = userIdParamsSchema.extend({
  body: updateUserSchema,
});

export const followOutputSchema = z.object({
  following: z.boolean(),
});

/** Una fila de la lista del admin: lleva el email, que es privado (ADR 0006). */
export const userListEntrySchema = userSummarySchema.extend({
  email: z.string(),
  createdAt: z.string().optional(),
  /** Avisos sin retirar. */
  warningsCount: z.number().int(),
});

export const SEARCH_MAX_LENGTH = 50;

export const listUsersInputSchema = z.object({
  cursor: mongoIdSchema.optional(),
  search: z.string().trim().min(1).max(SEARCH_MAX_LENGTH).optional(),
});

export const searchUsersInputSchema = listUsersInputSchema.required({
  search: true,
});

export const userSearchPageSchema = z.object({
  users: z.array(userSummarySchema),
  nextCursor: mongoIdSchema.nullable(),
});

export const userPageSchema = z.object({
  users: z.array(userListEntrySchema),
  nextCursor: mongoIdSchema.nullable(),
});
