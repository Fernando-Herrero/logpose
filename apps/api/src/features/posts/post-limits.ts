import { getPostTextMaxLength } from '@logpose/contracts/common/post.schemas';
import { ORPCError } from '@orpc/server';

import type { UserDocument } from '../users/user.mappers.js';

/** Lo que cada autor puede publicar, en un post o en un comentario. */
export function assertWithinPostLimits(
  author: Pick<UserDocument, 'verified' | 'guestExpiresAt'>,
  body: { text: string; images?: string[] },
) {
  const isTooLong = body.text.length > getPostTextMaxLength(author.verified);

  if (isTooLong || (author.guestExpiresAt && body.images?.length)) {
    throw new ORPCError('FORBIDDEN');
  }
}
