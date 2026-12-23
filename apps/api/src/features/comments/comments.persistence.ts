import { InjectCollection } from '@jperezmart/nest-mongodb';
import {
  COMMENT_PAGE_SIZE,
  type listCommentsInputSchema,
} from '@logpose/contracts/features/comments/schemas';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  type ClientSession,
  type Collection,
  type Filter,
  ObjectId,
} from 'mongodb';
import type * as z from 'zod/v4';

export type CommentDocument = {
  _id: ObjectId;
  postId: ObjectId;
  author: ObjectId;
  text: string;
  images: string[];
  likes: ObjectId[];
  isDeleted: boolean;
  parentComment?: ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
};

export type CommentPageQuery = z.infer<typeof listCommentsInputSchema>['query'];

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
      { key: { parentComment: 1, _id: 1 }, sparse: true },
    ]);
  }

  /**
   * Una página de comentarios del post, del más nuevo al más viejo, o de
   * respuestas a `parentId`, al revés. Un comentario borrado o de
   * `hiddenAuthorIds` sigue saliendo mientras tenga respuestas que se vean.
   */
  async findPage(
    postId: ObjectId,
    hiddenAuthorIds: ObjectId[],
    { cursor, parentId }: CommentPageQuery,
  ) {
    const visible: Filter<CommentDocument> = {
      author: { $nin: hiddenAuthorIds },
      isDeleted: false,
    };
    // simplificación: lee todas las respuestas del post, vale hasta unos miles.
    const answeredIds = parentId
      ? []
      : await this.comments.distinct('parentComment', { ...visible, postId });
    const rows = await this.comments
      .find({
        postId,
        $or: [visible, { _id: { $in: answeredIds.flatMap(id => id ?? []) } }],
        parentComment: parentId ? new ObjectId(parentId) : { $exists: false },
        ...(cursor && {
          _id: { [parentId ? '$gt' : '$lt']: new ObjectId(cursor) },
        }),
      })
      .sort({ _id: parentId ? 1 : -1 })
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
    data: Pick<
      CommentDocument,
      'postId' | 'author' | 'text' | 'images' | 'parentComment'
    >,
    session: ClientSession,
  ) {
    const now = new Date();
    const { insertedId } = await this.comments.insertOne(
      {
        ...data,
        _id: new ObjectId(),
        likes: [],
        isDeleted: false,
        createdAt: now,
        updatedAt: now,
      },
      { session },
    );

    return insertedId;
  }

  findActiveById(id: string, session?: ClientSession) {
    return this.comments.findOne(
      { _id: new ObjectId(id), isDeleted: false },
      { session },
    );
  }

  findActiveByIds(ids: ObjectId[]) {
    return this.comments
      .find({ _id: { $in: ids }, isDeleted: false })
      .toArray();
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
   * los suyos; quita su like del resto. Devuelve los posts que han perdido
   * comentarios.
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
    await this.comments.deleteMany(removed, { session });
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

  /** Respuestas de cada comentario sin las de `hiddenAuthorIds`; el que no tiene no sale. */
  countReplies(commentIds: ObjectId[], hiddenAuthorIds: ObjectId[]) {
    return this.countActive(
      {
        parentComment: { $in: commentIds },
        author: { $nin: hiddenAuthorIds },
      },
      'parentComment',
    );
  }

  private countActive(
    filter: Filter<CommentDocument>,
    field: 'postId' | 'parentComment',
    session?: ClientSession,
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
