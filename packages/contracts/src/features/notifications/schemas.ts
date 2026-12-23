import * as z from 'zod/v4';

import { mongoIdParamsSchema, mongoIdSchema } from '../../common/id.schemas.js';
import { postAuthorSchema } from '../../common/post.schemas.js';
import { userSummarySchema } from '../../common/user.schemas.js';

export const NOTIFICATION_PAGE_SIZE = 20;

export const notificationTypeSchema = z.enum([
  'follow',
  'like',
  'bookmark',
  'retweet',
  'comment',
  'reply',
  'comment_like',
]);

export const notificationSchema = z.object({
  _id: z.string(),
  type: notificationTypeSchema,
  from: postAuthorSchema,
  /** Falta en un follow, y si el post ya no existe o ya no se puede ver. */
  postId: z.string().optional(),
  /** El texto del comentario, o el del post si el aviso es de un post. */
  excerpt: z.string().optional(),
  read: z.boolean(),
  createdAt: z.string().optional(),
});

export const listNotificationsInputSchema = z.object({
  /** El `_id` de la última notificación de la página anterior. */
  cursor: mongoIdSchema.optional(),
});

export const notificationPageSchema = z.object({
  notifications: z.array(notificationSchema),
  nextCursor: mongoIdSchema.nullable(),
});

export const markNotificationsReadInputSchema = z.object({
  /** La más nueva que se ha visto: las que lleguen después siguen sin leer. */
  upTo: mongoIdSchema,
});

export const unreadNotificationCountSchema = z.object({
  count: z.number().int().nonnegative(),
});

export const failedNotificationSchema = z.object({
  _id: z.string(),
  type: notificationTypeSchema,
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
