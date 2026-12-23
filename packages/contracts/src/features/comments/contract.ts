import { oc } from '@orpc/contract';

import { postsErrors } from '../posts/contract.js';
import {
  createCommentInputSchema,
  createCommentOutputSchema,
} from './schemas.js';

export const commentsContract = oc.tag('Comments').router({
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
