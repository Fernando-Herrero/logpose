import type {
  listNotificationsInputSchema,
  notificationSchema,
} from '@logpose/contracts/features/notifications/schemas';
import { Injectable } from '@nestjs/common';
import type * as z from 'zod/v4';

import {
  isAdmin,
  type UserViewer,
  visiblePostsFilter,
} from '../auth/access.js';
import { CommentsPersistence } from '../comments/comments.persistence.js';
import { PostsPersistence } from '../posts/posts.persistence.js';
import { serializeAuthorEmbed } from '../users/user.mappers.js';
import { UsersPersistence } from '../users/users.persistence.js';
import { NotificationsPersistence } from './notifications.persistence.js';

type NotificationRow = z.infer<typeof notificationSchema>;

/** Las notificaciones que lee cada cuenta; crearlas es de `NotificationsService`. */
@Injectable()
export class NotificationInboxService {
  constructor(
    private readonly notificationsPersistence: NotificationsPersistence,
    private readonly usersPersistence: UsersPersistence,
    private readonly postsPersistence: PostsPersistence,
    private readonly commentsPersistence: CommentsPersistence,
  ) {}

  /** Las de una cuenta suspendida solo las ve el admin, como sus posts. */
  private async hiddenSenders(viewer: UserViewer) {
    return isAdmin(viewer) ? [] : this.usersPersistence.findSuspendedIds();
  }

  async list(
    viewer: UserViewer,
    input: z.infer<typeof listNotificationsInputSchema>,
  ) {
    const { notifications, nextCursor } =
      await this.notificationsPersistence.findPage(
        viewer.id,
        await this.hiddenSenders(viewer),
        input,
      );
    const visible = await visiblePostsFilter(viewer, this.usersPersistence);
    const [senders, posts, comments] = await Promise.all([
      this.usersPersistence.findByIds(notifications.map(row => row.from)),
      this.postsPersistence.findByIds(
        notifications.flatMap(row => row.postId ?? []),
        visible,
      ),
      this.commentsPersistence.findActiveByIds(
        notifications.flatMap(row => row.commentId ?? []),
      ),
    ]);

    return {
      notifications: notifications.flatMap<NotificationRow>(row => {
        const sender = senders.find(user => user._id.equals(row.from));
        // Sin remitente: su cuenta se ha borrado entre las dos lecturas.
        if (!sender) return [];

        const post = posts.find(({ _id }) => row.postId?.equals(_id));
        const source = row.commentId
          ? comments.find(({ _id }) => row.commentId?.equals(_id))
          : post;

        return [
          {
            _id: row._id.toString(),
            type: row.type,
            from: serializeAuthorEmbed(sender),
            ...(post && { postId: post._id.toString(), excerpt: source?.text }),
            read: row.read,
            createdAt: row.createdAt?.toISOString(),
          },
        ];
      }),
      nextCursor,
    };
  }

  /** Cuenta lo mismo que enseña `list`: sin las de cuentas suspendidas. */
  async unreadCount(viewer: UserViewer) {
    return {
      count: await this.notificationsPersistence.countUnread(
        viewer.id,
        await this.hiddenSenders(viewer),
      ),
    };
  }

  async markRead(viewer: UserViewer, upTo: string) {
    await this.notificationsPersistence.markRead(viewer.id, upTo);

    return this.unreadCount(viewer);
  }
}
