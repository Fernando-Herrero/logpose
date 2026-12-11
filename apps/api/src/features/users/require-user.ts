import { ORPCError } from '@orpc/server';

import type { UsersPersistence } from './users.persistence.js';

/** El usuario por id; lanza USER_NOT_FOUND si no existe. */
export async function requireUser(users: UsersPersistence, id: string) {
  const user = await users.findById(id);

  if (!user) {
    throw new ORPCError('USER_NOT_FOUND');
  }

  return user;
}
