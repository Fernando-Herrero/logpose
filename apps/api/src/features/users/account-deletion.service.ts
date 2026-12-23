import { MongoTransactionService } from '@jperezmart/nest-mongodb';
import { Injectable } from '@nestjs/common';
import { ORPCError } from '@orpc/server';

import { accessTo, type UserViewer } from '../auth/access.js';
import { SessionsPersistence } from '../auth/sessions.persistence.js';
import { CommentCountsService } from '../comments/comment-counts.service.js';
import { CommentsPersistence } from '../comments/comments.persistence.js';
import { ContactMessagesPersistence } from '../contact/contact-messages.persistence.js';
import { AccountNoticesPersistence } from '../moderation/account-notices.persistence.js';
import { WarningsPersistence } from '../moderation/warnings.persistence.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { PostInteractionsPersistence } from '../posts/post-interactions.persistence.js';
import { PostsPersistence } from '../posts/posts.persistence.js';
import { requireUser } from './require-user.js';
import { serializeSessionUser } from './user.mappers.js';
import { UsersPersistence } from './users.persistence.js';

/** Borrar una cuenta toca casi todas las colecciones: por eso va aparte del resto de la cuenta. */
@Injectable()
export class AccountDeletionService {
  constructor(
    private readonly usersPersistence: UsersPersistence,
    private readonly postsPersistence: PostsPersistence,
    private readonly interactionsPersistence: PostInteractionsPersistence,
    private readonly commentsPersistence: CommentsPersistence,
    private readonly commentCounts: CommentCountsService,
    private readonly notificationsService: NotificationsService,
    private readonly sessionsPersistence: SessionsPersistence,
    private readonly contactMessagesPersistence: ContactMessagesPersistence,
    private readonly warningsPersistence: WarningsPersistence,
    private readonly noticesPersistence: AccountNoticesPersistence,
    private readonly transactions: MongoTransactionService,
  ) {}

  /**
   * Borra la cuenta y todo lo que cuelga de ella en una transacción: si una
   * escritura falla, no queda nada a medias. Solo el propio usuario o el admin,
   * cuya cuenta no se borra.
   */
  async delete(targetUserId: string, viewer: UserViewer) {
    if (accessTo(viewer, targetUserId) !== 'full') {
      throw new ORPCError('FORBIDDEN');
    }

    const user = await requireUser(this.usersPersistence, targetUserId);

    // Sin su único admin, el panel se queda sin nadie.
    if (user.role === 'admin') {
      throw new ORPCError('FORBIDDEN');
    }

    await this.transactions.withTransaction(async session => {
      // Leída dentro: si un aviso la suspende a la vez, aquí ya se sabe.
      const locked = await this.usersPersistence.lockActive(
        targetUserId,
        session,
      );

      if (locked?.isActive) {
        await this.interactionsPersistence.shiftInteractionCounts(
          targetUserId,
          -1,
          session,
        );
      }

      const postIds = await this.postsPersistence.deleteByUser(
        targetUserId,
        session,
      );
      const touchedPostIds = await this.commentsPersistence.deleteByUser(
        targetUserId,
        postIds,
        session,
      );
      await this.commentCounts.sync(touchedPostIds, session);
      await this.notificationsService.deleteByPosts(postIds, session);
      await this.notificationsService.deleteByUser(targetUserId, session);
      await this.sessionsPersistence.deleteByUser(targetUserId, session);
      await this.contactMessagesPersistence.deleteByUser(targetUserId, session);
      await this.warningsPersistence.deleteByUser(targetUserId, session);
      await this.noticesPersistence.deleteByUser(targetUserId, session);
      await this.usersPersistence.deleteWithFollows(targetUserId, session);
    });

    return {
      ok: true as const,
      removed: serializeSessionUser(user),
    };
  }
}
