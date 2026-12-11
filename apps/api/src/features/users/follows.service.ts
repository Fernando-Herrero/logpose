import { MongoTransactionService } from '@jperezmart/nest-mongodb';
import { Injectable } from '@nestjs/common';
import { ORPCError } from '@orpc/server';
import type { ObjectId } from 'mongodb';

import { isAdmin, type Viewer } from '../auth/access.js';
import { NotificationsService } from '../notifications/notifications.service.js';
import { requireUser, requireVisibleUser } from './require-user.js';
import { serializeUserSummary } from './user.mappers.js';
import { UsersPersistence } from './users.persistence.js';

/** Seguir y dejar de seguir, y las listas de seguidores y seguidos. */
@Injectable()
export class FollowsService {
  constructor(
    private readonly usersPersistence: UsersPersistence,
    private readonly notificationsService: NotificationsService,
    private readonly transactions: MongoTransactionService,
  ) {}

  /** Lista resumida de seguidores del usuario. */
  async getFollowers(userId: string, viewer: Viewer) {
    const user = await requireVisibleUser(
      this.usersPersistence,
      userId,
      viewer,
    );

    return this.listUsers(user.followers, viewer);
  }

  /** Lista resumida de cuentas que sigue el usuario. */
  async getFollowing(userId: string, viewer: Viewer) {
    const user = await requireVisibleUser(
      this.usersPersistence,
      userId,
      viewer,
    );

    return this.listUsers(user.following, viewer);
  }

  /** Las suspendidas solo las ve el admin. */
  private async listUsers(ids: ObjectId[], viewer: Viewer) {
    const users = await this.usersPersistence.findByIds(ids);

    return users
      .filter(user => user.isActive || isAdmin(viewer))
      .map(serializeUserSummary);
  }

  /** El viewer sigue al target; crea la notificación de follow. */
  follow(viewerId: string, targetUserId: string) {
    return this.setFollowing(viewerId, targetUserId, true);
  }

  unfollow(viewerId: string, targetUserId: string) {
    return this.setFollowing(viewerId, targetUserId, false);
  }

  /** Lleva el follow al estado pedido y devuelve los contadores actualizados. */
  private async setFollowing(
    viewerId: string,
    targetUserId: string,
    following: boolean,
  ) {
    if (targetUserId === viewerId) {
      throw new ORPCError('CANNOT_FOLLOW_SELF');
    }

    const target = await requireUser(this.usersPersistence, targetUserId);

    // Una suspendida no existe para nadie que pueda seguir: el admin no sigue.
    if (!target.isActive) {
      throw new ORPCError('USER_NOT_FOUND');
    }

    const viewer = await this.usersPersistence.findById(viewerId);

    if (!viewer) {
      throw new ORPCError('UNAUTHORIZED');
    }

    const isFollowing = viewer.following.some(id => id.equals(targetUserId));

    if (isFollowing === following) {
      throw new ORPCError(following ? 'ALREADY_FOLLOWING' : 'NOT_FOLLOWING');
    }

    // Las dos caras del follow (y su aviso) se guardan juntas o no se guarda nada.
    await this.transactions.withTransaction(async session => {
      if (!following) {
        await this.usersPersistence.removeFollow(
          viewerId,
          targetUserId,
          session,
        );
        return;
      }

      if (
        !(await this.usersPersistence.addFollow(
          viewerId,
          targetUserId,
          session,
        ))
      ) {
        throw new ORPCError('USER_NOT_FOUND');
      }

      await this.notificationsService.notify(
        { type: 'follow', to: targetUserId, from: viewerId },
        session,
      );
    });

    const updatedViewer = await this.usersPersistence.findById(viewerId);
    const updatedTarget = await this.usersPersistence.findById(targetUserId);

    return {
      following,
      followersCount: updatedTarget?.followers.length ?? 0,
      followingCount: updatedViewer?.following.length ?? 0,
    };
  }
}
