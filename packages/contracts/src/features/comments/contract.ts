import { oc } from '@orpc/contract';

import { postsErrors } from '../posts/contract.js';
import {
  commentIdParamsSchema,
  commentPageSchema,
  commentsCountOutputSchema,
  createCommentInputSchema,
  listCommentsInputSchema,
} from './schemas.js';

export const commentsContract = oc.tag('Comments').router({
  list: oc
    .route({
      method: 'GET',
      path: '/posts/{id}/comments',
      inputStructure: 'detailed',
      description: 'List the comments of an original post, newest first',
    })
    .input(listCommentsInputSchema)
    .errors(postsErrors)
    .output(commentPageSchema),

  create: oc
    .route({
      method: 'POST',
      path: '/posts/{id}/comments',
      inputStructure: 'detailed',
      description: 'Comment on an original post; a retweet id is not found',
    })
    .input(createCommentInputSchema)
    .errors(postsErrors)
    .output(commentsCountOutputSchema),

  delete: oc
    .route({
      method: 'DELETE',
      path: '/comments/{id}',
      inputStructure: 'detailed',
      description: 'Soft-delete own comment; the admin can delete any',
    })
    .input(commentIdParamsSchema)
    .errors({
      COMMENT_NOT_FOUND: { status: 404, message: 'Comment not found' },
    })
    .output(commentsCountOutputSchema),
});
