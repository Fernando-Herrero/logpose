import { InjectCollection } from '@jperezmart/nest-mongodb';
import { COMMENT_PAGE_SIZE } from '@logpose/contracts/features/comments/schemas';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  type ClientSession,
  type Collection,
  type Filter,
  ObjectId,
} from 'mongodb';

export type CommentDocument = {
  _id: ObjectId;
  postId: ObjectId;
  author: ObjectId;
  text: string;
  images: string[];
  likes: ObjectId[];
  repliesCount: number;
  isReply: boolean;
  hashtags: string[];
  mentions: string[];
  isDeleted: boolean;
  source: string;
  language: string;
  parentComment?: ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
};

@Injectable()
export class CommentsPersistence implements OnModuleInit {
  constructor(
    @InjectCollection('comments')
    private readonly comments: Collection<CommentDocument>,
  ) {}

  async onModuleInit() {
    await this.comments.createIndexes([
      { key: { author: 1, postId: 1 } },
      { key: { postId: 1, _id: -1 } },
    ]);
  }

  /** Una página de comentarios del post, del más nuevo al más viejo. */
  async findPage(
    postId: ObjectId,
    hiddenAuthorIds: ObjectId[],
    cursor?: string,
  ) {
    const rows = await this.comments
      .find({
        postId,
        author: { $nin: hiddenAuthorIds },
        isDeleted: false,
        ...(cursor && { _id: { $lt: new ObjectId(cursor) } }),
      })
      .sort({ _id: -1 })
      // Uno de más: dice si hay otra página.
      .limit(COMMENT_PAGE_SIZE + 1)
      .toArray();
    const comments = rows.slice(0, COMMENT_PAGE_SIZE);

    return {
      comments,
      nextCursor:
        rows.length > COMMENT_PAGE_SIZE
          ? comments.at(-1)!._id.toString()
          : null,
    };
  }

  async insert(
    data: Pick<CommentDocument, 'postId' | 'author' | 'text'>,
    session: ClientSession,
  ) {
    const now = new Date();
    const { insertedId } = await this.comments.insertOne(
      {
        ...data,
        _id: new ObjectId(),
        images: [],
        likes: [],
        repliesCount: 0,
        isReply: false,
        hashtags: [],
        mentions: [],
        isDeleted: false,
        source: 'web',
        language: 'es',
        createdAt: now,
        updatedAt: now,
      },
      { session },
    );

    return insertedId;
  }

  findActiveById(id: string) {
    return this.comments.findOne({ _id: new ObjectId(id), isDeleted: false });
  }

  /** Quita el like de la cuenta si está en `likes` y lo añade si no; `null` si el comentario ya no existe. */
  toggleLike(id: ObjectId, userId: ObjectId, session: ClientSession) {
    return this.comments.findOneAndUpdate(
      { _id: id, isDeleted: false },
      [
        {
          $set: {
            likes: {
              $cond: [
                { $in: [userId, '$likes'] },
                { $setDifference: ['$likes', [userId]] },
                { $concatArrays: ['$likes', [userId]] },
              ],
            },
          },
        },
      ],
      { returnDocument: 'after', session },
    );
  }

  /** `false` si ya estaba borrado. */
  async softDelete(id: ObjectId, session: ClientSession) {
    const { matchedCount } = await this.comments.updateOne(
      { _id: id, isDeleted: false },
      { $set: { isDeleted: true, updatedAt: new Date() } },
      { session },
    );

    return matchedCount === 1;
  }

  distinctPostIdsByAuthor(authorId: string, session?: ClientSession) {
    return this.comments.distinct(
      'postId',
      { author: new ObjectId(authorId), isDeleted: false },
      { session },
    );
  }

  countByAuthor(authorId: string, postIds: ObjectId[]) {
    return this.comments.countDocuments({
      author: new ObjectId(authorId),
      postId: { $in: postIds },
      isDeleted: false,
    });
  }

  /**
   * Borra sus comentarios, los ajenos en sus posts y las respuestas ajenas a
   * los suyos; baja `repliesCount` en los padres que quedan y quita su like
   * del resto. Devuelve los posts que han perdido comentarios.
   */
  async deleteByUser(
    userId: string,
    postIds: ObjectId[],
    session: ClientSession,
  ) {
    const author = new ObjectId(userId);
    const ownIds = await this.comments.distinct('_id', { author }, { session });
    const removed: Filter<CommentDocument> = {
      $or: [
        { author },
        { parentComment: { $in: ownIds } },
        { postId: { $in: postIds } },
      ],
    };

    const touchedPostIds = await this.comments.distinct('postId', removed, {
      session,
    });
    const repliesByParent = await this.countActive(
      { $and: [removed, { parentComment: { $exists: true } }] },
      'parentComment',
      session,
    );

    await this.comments.deleteMany(removed, { session });
    // Después del borrado: un padre que también se ha ido ya no casa.
    if (repliesByParent.length > 0) {
      await this.comments.bulkWrite(
        repliesByParent.map(({ _id, count }) => ({
          updateOne: {
            filter: { _id },
            update: { $inc: { repliesCount: -count } },
          },
        })),
        { session },
      );
    }
    // simplificación: sin índice en `likes`, recorre comments; vale hasta decenas de miles.
    await this.comments.updateMany(
      { likes: author },
      { $pull: { likes: author } },
      { session },
    );

    return touchedPostIds;
  }

  /** Comentarios de cada post sin los de `hiddenAuthorIds`, con 0 en los que no tienen ninguno. */
  async countVisibleByPost(
    postIds: ObjectId[],
    hiddenAuthorIds: ObjectId[],
    session: ClientSession,
  ) {
    const counts = await this.countActive(
      { postId: { $in: postIds }, author: { $nin: hiddenAuthorIds } },
      'postId',
      session,
    );

    return postIds.map(postId => ({
      postId,
      count: counts.find(row => row._id.equals(postId))?.count ?? 0,
    }));
  }

  private countActive(
    filter: Filter<CommentDocument>,
    field: 'postId' | 'parentComment',
    session: ClientSession,
  ) {
    return this.comments
      .aggregate<{
        _id: ObjectId;
        count: number;
      }>(
        [
          { $match: { $and: [filter, { isDeleted: false }] } },
          { $group: { _id: `$${field}`, count: { $sum: 1 } } },
        ],
        { session },
      )
      .toArray();
  }
}
