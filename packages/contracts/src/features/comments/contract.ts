import { oc } from '@orpc/contract';

import { postsErrors } from '../posts/contract.js';
import {
  commentIdParamsSchema,
  commentPageSchema,
  commentsCountOutputSchema,
  createCommentInputSchema,
  listCommentsInputSchema,
  toggleCommentLikeOutputSchema,
} from './schemas.js';

const commentNotFound = {
  COMMENT_NOT_FOUND: { status: 404, message: 'Comment not found' },
} as const;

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
    .errors(commentNotFound)
    .output(commentsCountOutputSchema),

  toggleLike: oc
    .route({
      method: 'POST',
      path: '/comments/{id}/like',
      inputStructure: 'detailed',
      description: 'Toggle like on a comment',
    })
    .input(commentIdParamsSchema)
    .errors({ ...postsErrors, ...commentNotFound })
    .output(toggleCommentLikeOutputSchema),
});
