import { MongoTransactionService } from '@jperezmart/nest-mongodb';
import { Injectable } from '@nestjs/common';
import { ORPCError } from '@orpc/server';

import {
  accessTo,
  isAdmin,
  type UserViewer,
  type Viewer,
  visiblePostsFilter,
} from '../auth/access.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { assertWithinPostLimits } from '../posts/post-limits.js';
import { PostsPersistence } from '../posts/posts.persistence.js';
import { lockViewer } from '../users/require-user.js';
import { serializeAuthorEmbed } from '../users/user.mappers.js';
import { UsersPersistence } from '../users/users.persistence.js';
import { CommentCountsService } from './comment-counts.service.js';
import { CommentsPersistence } from './comments.persistence.js';

@Injectable()
export class CommentsService {
  constructor(
    private readonly commentsPersistence: CommentsPersistence,
    private readonly commentCounts: CommentCountsService,
    private readonly postsPersistence: PostsPersistence,
    private readonly usersPersistence: UsersPersistence,
    private readonly notificationsService: NotificationsService,
    private readonly transactions: MongoTransactionService,
  ) {}

  /** Solo el original: un retweet no tiene comentarios propios. */
  private async requireVisiblePost(postId: string, viewer: Viewer) {
    const visible = await visiblePostsFilter(viewer, this.usersPersistence);
    const post = await this.postsPersistence.findVisibleById(postId, {
      ...visible,
      isRetweet: false,
    });

    if (!post) {
      throw new ORPCError('POST_NOT_FOUND');
    }

    return post;
  }

  /** Los de cuentas suspendidas solo los ve el admin. */
  async list(postId: string, viewer: Viewer, cursor?: string) {
    const post = await this.requireVisiblePost(postId, viewer);
    const { comments, nextCursor } = await this.commentsPersistence.findPage(
      post._id,
      isAdmin(viewer) ? [] : await this.usersPersistence.findSuspendedIds(),
      cursor,
    );
    const authors = await this.usersPersistence.findByIds(
      comments.map(comment => comment.author),
    );

    return {
      comments: comments.flatMap(
        ({ _id, author: authorId, text, createdAt }) => {
          const author = authors.find(user => user._id.equals(authorId));

          // Sin autor: su cuenta se ha borrado entre las dos lecturas.
          return author
            ? [
                {
                  _id: _id.toString(),
                  author: serializeAuthorEmbed(author),
                  text,
                  createdAt: createdAt?.toISOString(),
                },
              ]
            : [];
        },
      ),
      nextCursor,
    };
  }

  async create(postId: string, viewer: UserViewer, text: string) {
    const post = await this.requireVisiblePost(postId, viewer);

    return this.transactions.withTransaction(async session => {
      const author = await lockViewer(this.usersPersistence, viewer, session);
      assertWithinPostLimits(author, { text });

      // Leído dentro: si lo borran a la vez, las dos escrituras del post chocan y esto se repite.
      if (!(await this.postsPersistence.findActiveById(postId, session))) {
        throw new ORPCError('POST_NOT_FOUND');
      }

      const commentId = await this.commentsPersistence.insert(
        { postId: post._id, author: author._id, text },
        session,
      );
      await this.notificationsService.notify(
        {
          type: 'comment',
          to: post.userId.toString(),
          from: viewer.id,
          postId,
          commentId: commentId.toString(),
        },
        session,
      );

      const [synced] = await this.commentCounts.sync([post._id], session);

      return { commentsCount: synced!.count };
    });
  }

  async delete(commentId: string, viewer: UserViewer) {
    const comment = await this.commentsPersistence.findActiveById(commentId);

    if (!comment) {
      throw new ORPCError('COMMENT_NOT_FOUND');
    }

    if (accessTo(viewer, comment.author.toString()) !== 'full') {
      throw new ORPCError('FORBIDDEN');
    }

    return this.transactions.withTransaction(async session => {
      if (!(await this.commentsPersistence.softDelete(comment._id, session))) {
        throw new ORPCError('COMMENT_NOT_FOUND');
      }

      const [synced] = await this.commentCounts.sync([comment.postId], session);

      return { commentsCount: synced!.count };
    });
  }
}
