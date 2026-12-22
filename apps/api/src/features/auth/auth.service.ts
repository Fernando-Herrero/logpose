import { randomInt } from 'node:crypto';

import {
  type createUserSchema,
  DEFAULT_PRIVACY,
  DEFAULT_USER_PREFERENCES,
} from '@logpose/contracts/common/user.schemas';
import { Injectable } from '@nestjs/common';
import { ORPCError } from '@orpc/server';
import bcrypt from 'bcrypt';
import type { Request, Response } from 'express';
import type * as z from 'zod/v4';

import { isDuplicateKeyError } from '../../integrations/mongodb/duplicate-key-error.js';
import { WarningsPersistence } from '../moderation/warnings.persistence.js';
import {
  serializeSessionUser,
  type UserDocument,
} from '../users/user.mappers.js';
import { UsersPersistence } from '../users/users.persistence.js';
import type { Viewer } from './access.js';
import { AuthSessionService } from './auth-session.service.js';

/** La ventana de entrada promete estas 24 horas. */
const GUEST_LIFETIME_MS = 24 * 60 * 60 * 1000;

function assertAnonymous(viewer: Viewer) {
  if (viewer.kind === 'user') {
    throw new ORPCError('ALREADY_AUTHENTICATED');
  }
}

@Injectable()
export class AuthService {
  constructor(
    private readonly authSession: AuthSessionService,
    private readonly usersPersistence: UsersPersistence,
    private readonly warningsPersistence: WarningsPersistence,
  ) {}

  async register(
    input: z.infer<typeof createUserSchema>,
    viewer: Viewer,
    res: Response,
  ) {
    assertAnonymous(viewer);

    return this.createAccount(
      { ...input, password: await bcrypt.hash(input.password, 10) },
      res,
    );
  }

  /** Cuenta de usar y tirar, una por visitante: así nadie pisa lo que hace otro. */
  async enterAsGuest(viewer: Viewer, res: Response) {
    assertAnonymous(viewer);
    const number = randomInt(100_000, 1_000_000).toString();
    const username = `invitado-${number}`;

    return this.createAccount(
      {
        username,
        firstName: 'Invitado',
        lastName: number,
        email: `${username}@guest.invalid`,
        // No es un hash de bcrypt: ninguna contraseña coincide.
        password: '',
        avatar: '/avatars/luffy/luffy-happy-400.webp',
        guestExpiresAt: new Date(Date.now() + GUEST_LIFETIME_MS),
      },
      res,
    );
  }

  private async createAccount(
    input: z.infer<typeof createUserSchema> &
      Pick<UserDocument, 'guestExpiresAt'>,
    res: Response,
  ) {
    const newUser = await this.usersPersistence
      .insert({
        ...input,
        privacy: input.privacy ?? DEFAULT_PRIVACY,
        preferences: DEFAULT_USER_PREFERENCES,
        role: 'user',
        verified: false,
        isActive: true,
        experience: 0,
        lastWatchedEpisode: 0,
        unlockedCards: {
          characters: [],
          items: [],
          fruits: [],
          swords: [],
          boats: [],
        },
        followers: [],
        following: [],
      })
      .catch((error: unknown) => {
        if (isDuplicateKeyError(error)) {
          throw new ORPCError('DUPLICATE_ACCOUNT');
        }
        throw error;
      });

    await this.authSession.open(newUser._id.toString(), res);

    return { user: serializeSessionUser(newUser) };
  }

  async login(
    input: { email: string; password: string },
    viewer: Viewer,
    res: Response,
  ) {
    assertAnonymous(viewer);
    const user = await this.usersPersistence.findByEmail(input.email, true);
    const valid = user
      ? await bcrypt.compare(input.password, user.password)
      : false;

    if (!user || !valid) {
      throw new ORPCError('INVALID_CREDENTIALS');
    }

    if (!user.isActive) {
      const last = await this.warningsPersistence.findLastActive(
        user._id.toString(),
      );
      throw new ORPCError('ACCOUNT_SUSPENDED', {
        data: { reason: last?.reason ?? null },
      });
    }

    await this.authSession.open(user._id.toString(), res);

    return { user: serializeSessionUser(user) };
  }

  async getMe(userId: string) {
    const user = await this.usersPersistence.findById(userId);

    if (!user) {
      throw new ORPCError('USER_NOT_FOUND');
    }

    return serializeSessionUser(user);
  }

  async changePassword(
    userId: string,
    input: { currentPassword: string; newPassword: string },
    res: Response,
  ) {
    const user = await this.usersPersistence.findById(userId);

    if (!user) {
      throw new ORPCError('USER_NOT_FOUND');
    }

    const isCurrentValid = await bcrypt.compare(
      input.currentPassword,
      user.password,
    );

    if (!isCurrentValid) {
      throw new ORPCError('INVALID_CURRENT_PASSWORD');
    }

    await this.usersPersistence.updatePassword(
      userId,
      await bcrypt.hash(input.newPassword, 10),
    );
    await this.authSession.rotate(userId, res);

    return { message: 'Password changed successfully' };
  }

  async logout(req: Request, res: Response) {
    await this.authSession.close(req, res);
    return { message: 'Logout successful' };
  }
}
