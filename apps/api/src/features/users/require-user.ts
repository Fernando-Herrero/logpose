import { ORPCError } from '@orpc/server';
import type { ClientSession } from 'mongodb';

import { accessTo, type UserViewer, type Viewer } from '../auth/access.js';
import type { UsersPersistence } from './users.persistence.js';

/** El usuario por id; lanza USER_NOT_FOUND si no existe. */
export async function requireUser(users: UsersPersistence, id: string) {
  const user = await users.findById(id);

  if (!user) {
    throw new ORPCError('USER_NOT_FOUND');
  }

  return user;
}

/** Como `requireUser`, y una cuenta suspendida tampoco existe salvo para el admin. */
export async function requireVisibleUser(
  users: UsersPersistence,
  id: string,
  viewer: Viewer,
) {
  const user = await requireUser(users, id);

  if (!user.isActive && accessTo(viewer, id) !== 'full') {
    throw new ORPCError('USER_NOT_FOUND');
  }

  return user;
}

/**
 * Bloquea al viewer en `session` frente al borrado de su cuenta: si se
 * cruzan, una de las dos transacciones choca y se repite.
 */
export async function lockViewer(
  users: UsersPersistence,
  viewer: UserViewer,
  session: ClientSession,
) {
  const user = await users.lockActive(viewer.id, session);

  if (!user) {
    throw new ORPCError('UNAUTHORIZED');
  }

  return user;
}
