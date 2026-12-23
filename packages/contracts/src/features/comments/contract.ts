import { oc } from '@orpc/contract';

import { postsErrors } from '../posts/contract.js';
import {
  commentPageSchema,
  createCommentInputSchema,
  createCommentOutputSchema,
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
    .output(createCommentOutputSchema),
});
