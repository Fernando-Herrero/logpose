import * as z from 'zod/v4';

import { mongoIdParamsSchema, mongoIdSchema } from '../../common/id.schemas.js';
import {
  createPostSchema,
  postAuthorSchema,
} from '../../common/post.schemas.js';

export const COMMENT_PAGE_SIZE = 20;

export const commentPublicSchema = z.object({
  status: z.literal('visible'),
  _id: z.string(),
  author: postAuthorSchema,
  text: z.string(),
  images: z.array(z.string()),
  likesCount: z.number(),
  userLiked: z.boolean(),
  /** 0 en una respuesta: solo hay un nivel. */
  repliesCount: z.number(),
  createdAt: z.string().optional(),
});

/** El hueco de un comentario que ya no se ve pero conserva respuestas. */
export const commentHiddenSchema = z.object({
  status: z.enum(['deleted', 'suspended']),
  ...commentPublicSchema.pick({ _id: true, repliesCount: true }).shape,
});

export const listCommentsInputSchema = mongoIdParamsSchema().extend({
  query: z.object({
    /** El `_id` del último comentario de la página anterior. */
    cursor: mongoIdSchema.optional(),
    /** Con él, las respuestas de ese comentario en vez de los comentarios del post. */
    parentId: mongoIdSchema.optional(),
  }),
});

export const commentPageSchema = z.object({
  comments: z.array(
    z.discriminatedUnion('status', [commentPublicSchema, commentHiddenSchema]),
  ),
  nextCursor: mongoIdSchema.nullable(),
});

export const createCommentInputSchema = mongoIdParamsSchema().extend({
  body: createPostSchema
    .pick({ text: true, images: true })
    .extend({ parentId: mongoIdSchema.optional() }),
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
