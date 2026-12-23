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

export const createCommentOutputSchema = z.object({
  /** Los que tiene ya el post, para el contador de su tarjeta. */
  commentsCount: z.number(),
});
