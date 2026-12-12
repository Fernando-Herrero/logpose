import { InjectCollection } from '@jperezmart/nest-mongodb';
import { Injectable } from '@nestjs/common';
import {
  type ClientSession,
  type Collection,
  type Filter,
  ObjectId,
} from 'mongodb';

import type { PostDocument } from './posts.mappers.js';
import { PostsPersistence } from './posts.persistence.js';

/**
 * Likes, guardados y retweets, con sus contadores. Viven en la colección
 * `posts`: un retweet es un post (ADR 0011) y lo demás, campos del original.
 */
@Injectable()
export class PostInteractionsPersistence {
  constructor(
    @InjectCollection('posts')
    private readonly posts: Collection<PostDocument>,
    private readonly postsPersistence: PostsPersistence,
  ) {}

  /**
   * Añade o quita `userId` del array `likes` o `bookmarks` y ajusta el contador
   * denormalizado. Sin leer antes: el primer `findOneAndUpdate` solo casa si el
   * usuario no está y lo añade; si no casa, el segundo lo quita; si tampoco,
   * el post no existe o no se ve. Va en la transacción de `session`: un toggle
   * a la vez sobre el mismo post da conflicto de escritura y el driver repite
   * la transacción entera, así que el contador no se descuadra.
   * Devuelve el post actualizado y si el usuario ya tenía el flag antes.
   */
  async toggleUserField(
    postId: string,
    userId: string,
    field: 'likes' | 'bookmarks',
    visible: Filter<PostDocument>,
    session: ClientSession,
  ) {
    const user = new ObjectId(userId);
    const countField = field === 'likes' ? 'likesCount' : 'bookmarksCount';
    const post = { ...visible, _id: new ObjectId(postId), isDeleted: false };
    const added = await this.posts.findOneAndUpdate(
      { ...post, [field]: { $ne: user } },
      { $addToSet: { [field]: user }, $inc: { [countField]: 1 } },
      { returnDocument: 'after', session },
    );

    if (added) {
      return { post: added, alreadyHad: false };
    }

    const removed = await this.posts.findOneAndUpdate(
      { ...post, [field]: user },
      { $pull: { [field]: user }, $inc: { [countField]: -1 } },
      { returnDocument: 'after', session },
    );

    return removed ? { post: removed, alreadyHad: true } : null;
  }

  async findRetweetedOriginalIds(userId: string, originalIds: string[]) {
    const validIds = originalIds.filter(id => ObjectId.isValid(id));

    if (validIds.length === 0) {
      return new Set<string>();
    }

    const rows = await this.posts
      .find(
        {
          userId: new ObjectId(userId),
          retweetOf: { $in: validIds.map(id => new ObjectId(id)) },
          isRetweet: true,
          isDeleted: false,
        },
        { projection: { retweetOf: 1 } },
      )
      .toArray();

    return new Set(rows.map(row => row.retweetOf!.toString()));
  }

  findUserRetweet(userId: string, originalId: string, session?: ClientSession) {
    return this.posts.findOne(
      {
        userId: new ObjectId(userId),
        retweetOf: new ObjectId(originalId),
        isRetweet: true,
        isDeleted: false,
      },
      { session },
    );
  }

  /** Sin rollback propio: si devuelve `null` a mitad, quien llama lanza y la transacción de `session` deshace lo escrito. */
  async toggleRetweet(
    originalId: string,
    userId: string,
    session: ClientSession,
  ) {
    const original = await this.postsPersistence.findActiveById(
      originalId,
      session,
    );

    if (!original || original.isRetweet) {
      return null;
    }

    const existing = await this.findUserRetweet(userId, originalId, session);

    if (existing) {
      await this.postsPersistence.softDeleteById(
        existing._id.toString(),
        session,
      );

      const updated = await this.posts.findOneAndUpdate(
        { _id: new ObjectId(originalId), isDeleted: false },
        {
          $pull: { retweets: existing._id },
          $inc: { retweetsCount: -1 },
          $set: { updatedAt: new Date() },
        },
        { returnDocument: 'after', session },
      );

      if (!updated) {
        return null;
      }

      return { original: updated, retweeted: false };
    }

    const retweetPost = await this.postsPersistence.insert(
      {
        text: original.text,
        userId: new ObjectId(userId),
        images: original.images,
        visibility: 'public',
        language: original.language,
        retweetOf: original._id,
      },
      session,
    );

    const updated = await this.posts.findOneAndUpdate(
      { _id: new ObjectId(originalId), isDeleted: false },
      {
        $addToSet: { retweets: retweetPost._id },
        $inc: { retweetsCount: 1 },
        $set: { updatedAt: new Date() },
      },
      { returnDocument: 'after', session },
    );

    return updated ? { original: updated, retweeted: true } : null;
  }

  /**
   * Suma `by` a los contadores de los posts a los que la cuenta dio like,
   * guardó o retuiteó. No toca los arrays: una suspendida deja de contar, pero
   * lo suyo sigue ahí para cuando se reactive.
   */
  async shiftInteractionCounts(
    userId: string,
    by: 1 | -1,
    session: ClientSession,
  ) {
    const user = new ObjectId(userId);
    const retweets = await this.posts
      .find(
        { userId: user, isRetweet: true },
        { projection: { retweetOf: 1 }, session },
      )
      .toArray();

    // Solo los originales que aún listan su retweet: los deshechos ya salieron.
    await this.posts.updateMany(
      {
        _id: { $in: retweets.flatMap(post => post.retweetOf ?? []) },
        retweets: { $in: retweets.map(post => post._id) },
      },
      { $inc: { retweetsCount: by } },
      { session },
    );
    await this.posts.updateMany(
      { likes: user },
      { $inc: { likesCount: by } },
      { session },
    );
    await this.posts.updateMany(
      { bookmarks: user },
      { $inc: { bookmarksCount: by } },
      { session },
    );
  }
}
