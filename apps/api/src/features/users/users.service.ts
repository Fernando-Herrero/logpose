import { isAvatarPathSelectable } from '@logpose/contracts/common/avatar';
import { updateUserSchema } from '@logpose/contracts/common/user.schemas';
import type {
  listUsersInputSchema,
  searchUsersInputSchema,
  updatePreferencesSchema,
} from '@logpose/contracts/features/users/schemas';
import { Injectable } from '@nestjs/common';
import { ORPCError } from '@orpc/server';
import * as z from 'zod/v4';

import { isDuplicateKeyError } from '../../integrations/mongodb/duplicate-key-error.js';
import {
  accessTo,
  isAdmin,
  requireAdmin,
  type UserViewer,
  type Viewer,
} from '../auth/access.js';
import { WarningsPersistence } from '../moderation/warnings.persistence.js';
import { requireUser } from './require-user.js';
import {
  serializeSessionUser,
  serializeUserListEntry,
  serializeUserProfile,
  serializeUserRankingEntry,
  serializeUserSummary,
} from './user.mappers.js';
import { UsersPersistence } from './users.persistence.js';

type UpdateUserBody = z.infer<typeof updateUserSchema>;
type UpdatePreferencesBody = z.infer<typeof updatePreferencesSchema>;

/** Por lo que busca cualquiera; el email es privado (ADR 0006) y solo lo añade el panel. */
const NAME_FIELDS = [
  'username',
  'firstName',
  'lastName',
  'displayName',
] as const;

/** El perfil, la lista del panel y el ranking, y la cuenta: editar, verificar y preferencias. */
@Injectable()
export class UsersService {
  constructor(
    private readonly usersPersistence: UsersPersistence,
    private readonly warningsPersistence: WarningsPersistence,
  ) {}

  async getById(userId: string, viewer: Viewer) {
    const user = await requireUser(this.usersPersistence, userId);

    if (accessTo(viewer, userId) === 'full') {
      return { access: 'full' as const, ...serializeSessionUser(user) };
    }

    return user.isActive
      ? { access: 'public' as const, ...serializeUserProfile(user) }
      : {
          access: 'suspended' as const,
          _id: user._id.toString(),
          username: user.username,
        };
  }

  /** Lista de usuarios del panel; solo el admin. */
  async list(viewer: UserViewer, input: z.infer<typeof listUsersInputSchema>) {
    requireAdmin(viewer);
    const page = await this.usersPersistence.findPage(input, [
      ...NAME_FIELDS,
      'email',
    ]);
    const warnings = await this.warningsPersistence.countActiveByUsers(
      page.users.map(user => user._id),
    );

    return {
      ...page,
      users: page.users.map(user =>
        serializeUserListEntry(user, warnings.get(user._id.toString()) ?? 0),
      ),
    };
  }

  /** Las cuentas suspendidas solo las encuentra el admin. */
  async search(
    viewer: UserViewer,
    input: z.infer<typeof searchUsersInputSchema>,
  ) {
    const page = await this.usersPersistence.findPage(
      input,
      NAME_FIELDS,
      isAdmin(viewer) ? {} : { isActive: true },
    );

    return { ...page, users: page.users.map(serializeUserSummary) };
  }

  /** Top 20 usuarios por experiencia (sidebar ranking del perfil). */
  async ranking() {
    const users = await this.usersPersistence.findRanking(20);
    return users.map(serializeUserRankingEntry);
  }

  /** Actualiza campos del perfil; valida avatar desbloqueado según progreso de serie. */
  async update(targetUserId: string, viewer: UserViewer, body: UpdateUserBody) {
    if (accessTo(viewer, targetUserId) !== 'full') {
      throw new ORPCError('FORBIDDEN');
    }

    const user = await requireUser(this.usersPersistence, targetUserId);

    if (
      body.avatar !== undefined &&
      !isAvatarPathSelectable(body.avatar, user.lastWatchedEpisode, user.avatar)
    ) {
      throw new ORPCError('FORBIDDEN');
    }

    const updatedUser = await this.usersPersistence
      .updateById(targetUserId, body)
      .catch((error: unknown) => {
        if (isDuplicateKeyError(error)) {
          throw new ORPCError('USERNAME_TAKEN');
        }
        throw error;
      });

    if (!updatedUser) {
      throw new ORPCError('USER_NOT_FOUND');
    }

    return serializeSessionUser(updatedUser);
  }

  /**
   * Marca la cuenta como verificada tras el pago simulado de premium.
   * `verified` no puede viajar por `update` (updateUserSchema es strict sobre
   * campos de perfil), de ahí el endpoint dedicado.
   */
  async verify(targetUserId: string, viewer: UserViewer) {
    return this.setVerified(targetUserId, viewer, true);
  }

  /** Cancela premium y retira la insignia. */
  async unverify(targetUserId: string, viewer: UserViewer) {
    return this.setVerified(targetUserId, viewer, false);
  }

  private async setVerified(
    targetUserId: string,
    viewer: UserViewer,
    verified: boolean,
  ) {
    if (accessTo(viewer, targetUserId) !== 'full') {
      throw new ORPCError('FORBIDDEN');
    }

    const updated = await this.usersPersistence.updateById(targetUserId, {
      verified,
    });

    if (!updated) {
      throw new ORPCError('USER_NOT_FOUND');
    }

    return {
      ok: true as const,
      user: serializeSessionUser(updated),
    };
  }

  async updatePreferences(
    targetUserId: string,
    viewer: UserViewer,
    body: UpdatePreferencesBody,
  ) {
    if (accessTo(viewer, targetUserId) !== 'full') {
      throw new ORPCError('FORBIDDEN');
    }

    const updated = await this.usersPersistence.updatePreferences(
      targetUserId,
      body,
    );

    if (!updated) {
      throw new ORPCError('USER_NOT_FOUND');
    }

    return serializeSessionUser(updated);
  }
}
