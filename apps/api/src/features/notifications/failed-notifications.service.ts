import type { listFailedNotificationsInputSchema } from '@logpose/contracts/features/notifications/schemas';
import { Injectable } from '@nestjs/common';
import { ORPCError } from '@orpc/server';
import { ObjectId } from 'mongodb';
import type * as z from 'zod/v4';

import { requireAdmin, type UserViewer } from '../auth/access.js';
import { UsersPersistence } from '../users/users.persistence.js';
import { serializeFailedNotification } from './failed-notifications.mappers.js';
import { NotificationEventsPersistence } from './notification-events.persistence.js';

/** Avisos que agotaron sus reintentos: el admin los ve, los reintenta o los descarta. */
@Injectable()
export class FailedNotificationsService {
  constructor(
    private readonly eventsPersistence: NotificationEventsPersistence,
    private readonly usersPersistence: UsersPersistence,
  ) {}

  async list(
    viewer: UserViewer,
    input: z.infer<typeof listFailedNotificationsInputSchema>,
  ) {
    requireAdmin(viewer);
    const { events, nextCursor } =
      await this.eventsPersistence.findFailedPage(input);

    const ids = new Set(
      events.flatMap(({ notification }) => [
        notification.from,
        notification.to,
      ]),
    );
    const users = await this.usersPersistence.findByIds(
      [...ids].map(id => new ObjectId(id)),
    );
    const usersById = new Map(users.map(user => [user._id.toString(), user]));

    return {
      notifications: events.map(event =>
        serializeFailedNotification(event, usersById),
      ),
      nextCursor,
    };
  }

  async count(viewer: UserViewer) {
    requireAdmin(viewer);

    return { count: await this.eventsPersistence.countFailed() };
  }

  async retryAll(viewer: UserViewer) {
    requireAdmin(viewer);

    return { retried: await this.eventsPersistence.requeueFailed() };
  }

  async retry(id: string, viewer: UserViewer) {
    requireAdmin(viewer);

    if (!(await this.eventsPersistence.requeueFailed(id))) {
      throw new ORPCError('FAILED_NOTIFICATION_NOT_FOUND');
    }

    return { ok: true as const };
  }

  async discard(id: string, viewer: UserViewer) {
    requireAdmin(viewer);

    if (!(await this.eventsPersistence.deleteFailed(id))) {
      throw new ORPCError('FAILED_NOTIFICATION_NOT_FOUND');
    }

    return { ok: true as const };
  }
}
