import * as z from 'zod/v4';

import { mongoIdParamsSchema } from '../../common/id.schemas.js';
import { createPostSchema } from '../../common/post.schemas.js';

export const createCommentInputSchema = mongoIdParamsSchema().extend({
  body: createPostSchema.pick({ text: true }),
});

export const createCommentOutputSchema = z.object({
  /** Los que tiene ya el post, para el contador de su tarjeta. */
  commentsCount: z.number(),
});
