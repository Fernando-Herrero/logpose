import { MongoTransactionService } from '@jperezmart/nest-mongodb';
import type {
  commentPageSchema,
  createCommentInputSchema,
} from '@logpose/contracts/features/comments/schemas';
import { Injectable } from '@nestjs/common';
import { ORPCError } from '@orpc/server';
import type { ClientSession, ObjectId } from 'mongodb';
import type * as z from 'zod/v4';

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
import {
  type CommentPageQuery,
  CommentsPersistence,
} from './comments.persistence.js';

type NewComment = z.infer<typeof createCommentInputSchema>['body'];
type CommentRow = z.infer<typeof commentPageSchema>['comments'][number];

/** Se cuentan al leer, y no en un campo: así una suspendida deja de contar sola. */
const likesFor = (
  likes: ObjectId[],
  viewer: Viewer,
  suspended: ObjectId[],
) => ({
  likesCount: likes.filter(id => !suspended.some(other => other.equals(id)))
    .length,
  userLiked: viewer.kind === 'user' && likes.some(id => id.equals(viewer.id)),
});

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

  /** El de una cuenta suspendida solo existe para el admin. */
  private async requireVisibleComment(
    commentId: string,
    viewer: Viewer,
    suspended: ObjectId[],
    session?: ClientSession,
  ) {
    const comment = await this.commentsPersistence.findActiveById(
      commentId,
      session,
    );

    if (
      !comment ||
      (!isAdmin(viewer) && suspended.some(id => id.equals(comment.author)))
    ) {
      throw new ORPCError('COMMENT_NOT_FOUND');
    }

    return comment;
  }

  /** Los de cuentas suspendidas solo los ve el admin; el resto, su hueco si tienen respuestas. */
  async list(postId: string, viewer: Viewer, query: CommentPageQuery = {}) {
    const post = await this.requireVisiblePost(postId, viewer);
    const suspended = await this.usersPersistence.findSuspendedIds();
    const hidden = isAdmin(viewer) ? [] : suspended;
    const { comments, nextCursor } = await this.commentsPersistence.findPage(
      post._id,
      hidden,
      query,
    );
    const [authors, replies] = await Promise.all([
      this.usersPersistence.findByIds(comments.map(comment => comment.author)),
      this.commentsPersistence.countReplies(
        comments.map(comment => comment._id),
        hidden,
      ),
    ]);

    return {
      comments: comments.flatMap<CommentRow>(
        ({
          _id,
          author: authorId,
          text,
          images,
          likes,
          isDeleted,
          createdAt,
        }) => {
          const base = {
            _id: _id.toString(),
            repliesCount: replies.find(row => row._id.equals(_id))?.count ?? 0,
          };

          if (isDeleted) {
            return [{ ...base, status: 'deleted' }];
          }

          if (hidden.some(id => id.equals(authorId))) {
            return [{ ...base, status: 'suspended' }];
          }

          const author = authors.find(user => user._id.equals(authorId));

          // Sin autor: su cuenta se ha borrado entre las dos lecturas.
          return author
            ? [
                {
                  ...base,
                  status: 'visible',
                  author: serializeAuthorEmbed(author),
                  text,
                  images,
                  ...likesFor(likes, viewer, suspended),
                  createdAt: createdAt?.toISOString(),
                },
              ]
            : [];
        },
      ),
      nextCursor,
    };
  }

  /** Con `parentId`, responde a ese comentario, que no puede ser otra respuesta: hay un solo nivel. */
  async create(
    postId: string,
    viewer: UserViewer,
    { text, images = [], parentId }: NewComment,
  ) {
    const post = await this.requireVisiblePost(postId, viewer);

    return this.transactions.withTransaction(async session => {
      const author = await lockViewer(this.usersPersistence, viewer, session);
      assertWithinPostLimits(author, { text, images });

      // Leído dentro: si lo borran a la vez, las dos escrituras del post chocan y esto se repite.
      if (!(await this.postsPersistence.findActiveById(postId, session))) {
        throw new ORPCError('POST_NOT_FOUND');
      }

      const parent =
        parentId &&
        (await this.requireVisibleComment(
          parentId,
          viewer,
          await this.usersPersistence.findSuspendedIds(session),
          session,
        ));

      if (parent && (parent.parentComment || !parent.postId.equals(post._id))) {
        throw new ORPCError('COMMENT_NOT_FOUND');
      }

      const commentId = await this.commentsPersistence.insert(
        {
          postId: post._id,
          author: author._id,
          text,
          images,
          ...(parent && { parentComment: parent._id }),
        },
        session,
      );
      const notice = {
        from: viewer.id,
        postId,
        commentId: commentId.toString(),
      };

      if (parent) {
        await this.notificationsService.notify(
          { ...notice, type: 'reply', to: parent.author.toString() },
          session,
        );
      }

      // Si le responden en su propio post, le basta el aviso de respuesta.
      if (!parent || !parent.author.equals(post.userId)) {
        await this.notificationsService.notify(
          { ...notice, type: 'comment', to: post.userId.toString() },
          session,
        );
      }

      const [synced] = await this.commentCounts.sync([post._id], session);

      return { commentsCount: synced!.count };
    });
  }

  async toggleLike(commentId: string, viewer: UserViewer) {
    const suspended = await this.usersPersistence.findSuspendedIds();
    const comment = await this.requireVisibleComment(
      commentId,
      viewer,
      suspended,
    );
    await this.requireVisiblePost(comment.postId.toString(), viewer);

    return this.transactions.withTransaction(async session => {
      const user = await lockViewer(this.usersPersistence, viewer, session);
      const updated = await this.commentsPersistence.toggleLike(
        comment._id,
        user._id,
        session,
      );

      if (!updated) {
        throw new ORPCError('COMMENT_NOT_FOUND');
      }

      const likes = likesFor(updated.likes, viewer, suspended);

      if (likes.userLiked) {
        await this.notificationsService.notify(
          {
            type: 'comment_like',
            to: comment.author.toString(),
            from: viewer.id,
            postId: comment.postId.toString(),
            commentId,
          },
          session,
        );
      }

      return likes;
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

      await this.notificationsService.deleteByPosts(
        [comment.postId],
        session,
        comment._id,
      );
      const [synced] = await this.commentCounts.sync([comment.postId], session);

      return { commentsCount: synced!.count };
    });
  }
}
