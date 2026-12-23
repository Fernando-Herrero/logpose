import { Injectable } from '@nestjs/common';
import type { ClientSession, ObjectId } from 'mongodb';

import { PostsPersistence } from '../posts/posts.persistence.js';
import { UsersPersistence } from '../users/users.persistence.js';
import { CommentsPersistence } from './comments.persistence.js';

/** El `commentsCount` de los posts: comentarios sin borrar, menos los de cuentas suspendidas. */
@Injectable()
export class CommentCountsService {
  constructor(
    private readonly commentsPersistence: CommentsPersistence,
    private readonly postsPersistence: PostsPersistence,
    private readonly usersPersistence: UsersPersistence,
  ) {}

  /** Recuenta los comentarios de cada post y guarda el número en él. */
  async sync(postIds: ObjectId[], session: ClientSession) {
    const counts = await this.commentsPersistence.countVisibleByPost(
      postIds,
      await this.usersPersistence.findSuspendedIds(session),
      session,
    );
    await this.postsPersistence.syncCommentsCount(counts, session);

    return counts;
  }

  /** Los posts que ha comentado la cuenta; después de cambiar su `isActive`. */
  async syncByAuthor(userId: string, session: ClientSession) {
    await this.sync(
      await this.commentsPersistence.distinctPostIdsByAuthor(userId, session),
      session,
    );
  }
}
