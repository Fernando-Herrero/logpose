import * as z from 'zod/v4';

import { mongoIdParamsSchema, mongoIdSchema } from '../../common/id.schemas.js';
import { userSummarySchema } from '../../common/user.schemas.js';

export const failedNotificationSchema = z.object({
  _id: z.string(),
  type: z.enum(['follow', 'like', 'bookmark', 'retweet', 'comment', 'reply']),
  /** `null` si la cuenta ya no existe. */
  from: userSummarySchema.nullable(),
  to: userSummarySchema.nullable(),
  postId: z.string().optional(),
  error: z.string(),
  failedAt: z.string(),
});

export const listFailedNotificationsInputSchema = z.object({
  cursor: mongoIdSchema.optional(),
});

export const failedNotificationPageSchema = z.object({
  notifications: z.array(failedNotificationSchema),
  nextCursor: mongoIdSchema.nullable(),
});

export const failedNotificationCountSchema = z.object({
  count: z.number().int().nonnegative(),
});

export const failedNotificationIdParamsSchema = mongoIdParamsSchema();

export const retryAllFailedNotificationsOutputSchema = z.object({
  retried: z.number().int().nonnegative(),
});

export const failedNotificationOkSchema = z.object({ ok: z.literal(true) });
