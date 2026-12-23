import { InjectCollection } from '@jperezmart/nest-mongodb';
import {
  type listNotificationsInputSchema,
  NOTIFICATION_PAGE_SIZE,
  type notificationTypeSchema,
} from '@logpose/contracts/features/notifications/schemas';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import { type ClientSession, type Collection, ObjectId } from 'mongodb';
import type * as z from 'zod/v4';

import { isDuplicateKeyError } from '../../integrations/mongodb/duplicate-key-error.js';

export type NotificationType = z.infer<typeof notificationTypeSchema>;

export type NotificationDocument = {
  _id: ObjectId;
  type: NotificationType;
  to: ObjectId;
  from: ObjectId;
  postId?: ObjectId;
  commentId?: ObjectId;
  read: boolean;
  createdAt?: Date;
  updatedAt?: Date;
};

export type NewNotification =
  | { type: 'follow'; to: string; from: string }
  | {
      type: 'like' | 'bookmark' | 'retweet';
      to: string;
      from: string;
      postId: string;
    }
  | {
      type: 'comment' | 'reply' | 'comment_like';
      to: string;
      from: string;
      postId: string;
      commentId: string;
    };

@Injectable()
export class NotificationsPersistence implements OnModuleInit {
  constructor(
    @InjectCollection('notifications')
    private readonly notifications: Collection<NotificationDocument>,
  ) {}

  async onModuleInit() {
    await this.notifications.createIndexes([
      { key: { to: 1, _id: -1 } },
      { key: { from: 1 } },
      { key: { postId: 1 } },
      // Una por remitente, tipo y post; cada comentario trae su commentId y no choca.
      {
        key: { type: 1, to: 1, from: 1, postId: 1, commentId: 1 },
        unique: true,
      },
    ]);
  }

  /** Guarda la notificación si no existe ya; quién la recibe lo decide `NotificationsService.deliver`. */
  async create(notification: NewNotification) {
    const now = new Date();
    await this.notifications
      .insertOne({
        _id: new ObjectId(),
        type: notification.type,
        to: new ObjectId(notification.to),
        from: new ObjectId(notification.from),
        ...('postId' in notification && {
          postId: new ObjectId(notification.postId),
        }),
        ...('commentId' in notification && {
          commentId: new ObjectId(notification.commentId),
        }),
        read: false,
        createdAt: now,
        updatedAt: now,
      })
      .catch((error: unknown) => {
        if (!isDuplicateKeyError(error)) throw error;
      });
  }

  /** Una página de las de `to`, de la más nueva a la más vieja, sin las de `hiddenSenderIds`. */
  async findPage(
    to: string,
    hiddenSenderIds: ObjectId[],
    { cursor }: z.infer<typeof listNotificationsInputSchema>,
  ) {
    const rows = await this.notifications
      .find({
        to: new ObjectId(to),
        from: { $nin: hiddenSenderIds },
        ...(cursor && { _id: { $lt: new ObjectId(cursor) } }),
      })
      .sort({ _id: -1 })
      // Una de más: dice si hay otra página.
      .limit(NOTIFICATION_PAGE_SIZE + 1)
      .toArray();
    const notifications = rows.slice(0, NOTIFICATION_PAGE_SIZE);

    return {
      notifications,
      nextCursor:
        rows.length > NOTIFICATION_PAGE_SIZE
          ? notifications.at(-1)!._id.toString()
          : null,
    };
  }

  countUnread(to: string, hiddenSenderIds: ObjectId[]) {
    return this.notifications.countDocuments({
      to: new ObjectId(to),
      read: false,
      from: { $nin: hiddenSenderIds },
    });
  }

  async markRead(to: string, upTo: string) {
    await this.notifications.updateMany(
      { to: new ObjectId(to), read: false, _id: { $lte: new ObjectId(upTo) } },
      { $set: { read: true, updatedAt: new Date() } },
    );
  }

  /** Las de esos posts; con `commentId`, solo las de ese comentario. */
  async deleteByPosts(
    postIds: ObjectId[],
    session: ClientSession,
    commentId?: ObjectId,
  ) {
    await this.notifications.deleteMany(
      { postId: { $in: postIds }, ...(commentId && { commentId }) },
      { session },
    );
  }

  async deleteByUser(userId: string, session: ClientSession) {
    const user = new ObjectId(userId);
    await this.notifications.deleteMany(
      { $or: [{ to: user }, { from: user }] },
      { session },
    );
  }
}
