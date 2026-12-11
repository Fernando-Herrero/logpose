import { ORPCError } from '@orpc/server';

import { accessTo, type Viewer } from '../auth/access.js';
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
