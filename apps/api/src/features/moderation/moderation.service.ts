import { MongoTransactionService } from '@jperezmart/nest-mongodb';
import {
  type acknowledgeNoticesInputSchema,
  type retireWarningInputSchema,
  WARNINGS_TO_SUSPEND,
  type warnInputSchema,
} from '@logpose/contracts/features/moderation/schemas';
import { Injectable } from '@nestjs/common';
import { ORPCError } from '@orpc/server';
import { type ClientSession, ObjectId } from 'mongodb';
import type * as z from 'zod/v4';

import { requireAdmin, type UserViewer } from '../auth/access.js';
import { CommentCountsService } from '../comments/comment-counts.service.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PostInteractionsPersistence } from '../posts/post-interactions.persistence.js';
import { PostsPersistence } from '../posts/posts.persistence.js';
import { UsersPersistence } from '../users/users.persistence.js';
import { AccountNoticesPersistence } from './account-notices.persistence.js';
import {
  type NoticeBody,
  serializeAccountNotice,
  serializeWarning,
} from './moderation.mappers.js';
import { WarningsPersistence } from './warnings.persistence.js';

@Injectable()
export class ModerationService {
  constructor(
    private readonly transactions: MongoTransactionService,
    private readonly usersPersistence: UsersPersistence,
    private readonly postsPersistence: PostsPersistence,
    private readonly interactionsPersistence: PostInteractionsPersistence,
    private readonly commentCounts: CommentCountsService,
    private readonly warningsPersistence: WarningsPersistence,
    private readonly noticesPersistence: AccountNoticesPersistence,
    private readonly notificationsService: NotificationsService,
  ) {}

  /** Lo que ve el admin en la ficha; tras un cambio, leído dentro de su transacción. */
  private async moderationOf(userId: string, session?: ClientSession) {
    // Seguidas, no con `Promise.all`: una transacción no admite operaciones en paralelo.
    const user = await this.usersPersistence.findAccessById(userId, session);
    const warnings = await this.warningsPersistence.findByUser(userId, session);

    if (!user) {
      throw new ORPCError('USER_NOT_FOUND');
    }

    return {
      isActive: user.isActive,
      warnings: warnings.map(serializeWarning),
    };
  }

  /** Suspende o reactiva, y ajusta los contadores de los posts donde ha participado. */
  private async setActiveIn(
    userId: string,
    isActive: boolean,
    session: ClientSession,
  ) {
    await this.usersPersistence.setActive(userId, isActive, session);
    await this.interactionsPersistence.shiftInteractionCounts(
      userId,
      isActive ? 1 : -1,
      session,
    );
    await this.commentCounts.syncByAuthor(userId, session);
  }

  private async reactivateIn(userId: string, session: ClientSession) {
    await this.setActiveIn(userId, true, session);
    const activeCount = await this.warningsPersistence.countActive(
      userId,
      session,
    );
    await this.notify(userId, { kind: 'reactivated', activeCount }, session);
  }

  private notify(userId: string, notice: NoticeBody, session: ClientSession) {
    return this.noticesPersistence.insert(
      { ...notice, userId: new ObjectId(userId), createdAt: new Date() },
      session,
    );
  }

  /** El post por el que se avisa y su autor; en un retweet, el original, que es de quien es el texto. */
  private async findWarnedPost(postId: string, session: ClientSession) {
    const post = await this.postsPersistence.findActiveById(postId, session);
    // Un retweet vivo siempre envuelve un original vivo (`softDeleteById`).
    const original =
      post?.isRetweet && post.retweetOf
        ? await this.postsPersistence.findActiveById(
            post.retweetOf.toString(),
            session,
          )
        : post;

    if (!original) {
      throw new ORPCError('POST_NOT_FOUND');
    }

    return { userId: original.userId.toString(), post: original };
  }

  async warn(viewer: UserViewer, input: z.infer<typeof warnInputSchema>) {
    requireAdmin(viewer);

    return this.transactions.withTransaction(async session => {
      const { userId, post, deletePost } =
        'postId' in input
          ? {
              ...(await this.findWarnedPost(input.postId, session)),
              deletePost: input.deletePost,
            }
          : { userId: input.userId, post: null, deletePost: false };
      const user = await this.usersPersistence.lockActive(userId, session);

      if (!user) {
        throw new ORPCError('USER_NOT_FOUND');
      }

      if (user.role === 'admin') {
        throw new ORPCError('FORBIDDEN');
      }

      if (!user.isActive) {
        throw new ORPCError('USER_SUSPENDED');
      }

      if (post && deletePost) {
        await this.postsPersistence.softDeleteById(
          post._id.toString(),
          session,
        );
        await this.notificationsService.deleteByPosts([post._id], session);
      }

      await this.warningsPersistence.insert(
        {
          userId: user._id,
          reason: input.reason,
          ...(post && { post: { _id: post._id, text: post.text } }),
          createdAt: new Date(),
        },
        session,
      );
      const activeCount = await this.warningsPersistence.countActive(
        userId,
        session,
      );
      await this.notify(
        userId,
        {
          kind: 'warning',
          reason: input.reason,
          ...(post && { postText: post.text }),
          activeCount,
        },
        session,
      );

      if (activeCount >= WARNINGS_TO_SUSPEND) {
        await this.setActiveIn(userId, false, session);
      }

      return this.moderationOf(userId, session);
    });
  }

  async retire(
    viewer: UserViewer,
    id: string,
    { reason }: z.infer<typeof retireWarningInputSchema>['body'],
  ) {
    requireAdmin(viewer);

    return this.transactions.withTransaction(async session => {
      const warning = await this.warningsPersistence.findById(id, session);

      if (!warning) {
        throw new ORPCError('WARNING_NOT_FOUND');
      }

      if (warning.retired) {
        throw new ORPCError('WARNING_ALREADY_RETIRED');
      }

      const userId = warning.userId.toString();
      const user = await this.usersPersistence.lockActive(userId, session);

      // Borrar la cuenta borra sus avisos: sin cuenta, el aviso ya no existe.
      if (!user) {
        throw new ORPCError('WARNING_NOT_FOUND');
      }

      await this.warningsPersistence.retire(id, reason, session);
      await this.notify(
        userId,
        { kind: 'warning_retired', reason, warningReason: warning.reason },
        session,
      );

      const activeCount = await this.warningsPersistence.countActive(
        userId,
        session,
      );

      if (!user.isActive && activeCount < WARNINGS_TO_SUSPEND) {
        await this.reactivateIn(userId, session);
      }

      return this.moderationOf(userId, session);
    });
  }

  /** Reactiva sin retirar avisos: el siguiente la vuelve a suspender. */
  async reactivate(viewer: UserViewer, userId: string) {
    requireAdmin(viewer);

    return this.transactions.withTransaction(async session => {
      const user = await this.usersPersistence.lockActive(userId, session);

      if (!user) {
        throw new ORPCError('USER_NOT_FOUND');
      }

      if (user.isActive) {
        throw new ORPCError('USER_NOT_SUSPENDED');
      }

      await this.reactivateIn(userId, session);

      return this.moderationOf(userId, session);
    });
  }

  async get(viewer: UserViewer, userId: string) {
    requireAdmin(viewer);

    return this.moderationOf(userId);
  }

  async notices(viewer: UserViewer) {
    const notices = await this.noticesPersistence.findUnseenByUser(viewer.id);

    return { notices: notices.map(serializeAccountNotice) };
  }

  async acknowledgeNotices(
    viewer: UserViewer,
    { upTo }: z.infer<typeof acknowledgeNoticesInputSchema>,
  ) {
    await this.noticesPersistence.markSeenUpTo(viewer.id, upTo);

    return { ok: true as const };
  }
}
