import * as z from 'zod/v4';

import { mongoIdParamsSchema, mongoIdSchema } from '../../common/id.schemas.js';
import {
  createPostSchema,
  postAuthorSchema,
} from '../../common/post.schemas.js';

export const COMMENT_PAGE_SIZE = 20;

export const commentPublicSchema = z.object({
  _id: z.string(),
  author: postAuthorSchema,
  text: z.string(),
  likesCount: z.number(),
  userLiked: z.boolean(),
  createdAt: z.string().optional(),
});

export const listCommentsInputSchema = mongoIdParamsSchema().extend({
  /** El `_id` del último comentario de la página anterior. */
  query: z.object({ cursor: mongoIdSchema.optional() }),
});

export const commentPageSchema = z.object({
  comments: z.array(commentPublicSchema),
  nextCursor: mongoIdSchema.nullable(),
});

export const createCommentInputSchema = mongoIdParamsSchema().extend({
  body: createPostSchema.pick({ text: true }),
});

export const commentIdParamsSchema = mongoIdParamsSchema();

export const toggleCommentLikeOutputSchema = commentPublicSchema.pick({
  likesCount: true,
  userLiked: true,
});

export const commentsCountOutputSchema = z.object({
  /** Los que le quedan al post tras el cambio, para el contador de su tarjeta. */
  commentsCount: z.number(),
});
