import { MongoTransactionService } from '@jperezmart/nest-mongodb';
import { Injectable } from '@nestjs/common';
import { ORPCError } from '@orpc/server';

import { type UserViewer, visiblePostsFilter } from '../auth/access.js';
import { assertWithinPostLimits } from '../posts/post-limits.js';
import { PostsPersistence } from '../posts/posts.persistence.js';
import { lockViewer } from '../users/require-user.js';
import { UsersPersistence } from '../users/users.persistence.js';
import { CommentsPersistence } from './comments.persistence.js';

@Injectable()
export class CommentsService {
  constructor(
    private readonly commentsPersistence: CommentsPersistence,
    private readonly postsPersistence: PostsPersistence,
    private readonly usersPersistence: UsersPersistence,
    private readonly transactions: MongoTransactionService,
  ) {}

  /** Se comenta el original: un retweet no tiene comentarios propios. */
  async create(postId: string, viewer: UserViewer, text: string) {
    const visible = await visiblePostsFilter(viewer, this.usersPersistence);
    const post = await this.postsPersistence.findVisibleById(postId, {
      ...visible,
      isRetweet: false,
    });

    if (!post) {
      throw new ORPCError('POST_NOT_FOUND');
    }

    return this.transactions.withTransaction(async session => {
      const author = await lockViewer(this.usersPersistence, viewer, session);
      assertWithinPostLimits(author, { text });

      // Leído dentro: si lo borran a la vez, las dos escrituras del post chocan y esto se repite.
      if (!(await this.postsPersistence.findActiveById(postId, session))) {
        throw new ORPCError('POST_NOT_FOUND');
      }

      await this.commentsPersistence.insert(
        { postId: post._id, author: author._id, text },
        session,
      );
      const counts = await this.commentsPersistence.countActiveByPost(
        [post._id],
        session,
      );
      await this.postsPersistence.syncCommentsCount(counts, session);

      return { commentsCount: counts[0]!.count };
    });
  }
}
