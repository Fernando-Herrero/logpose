import 'reflect-metadata';

import { MongoModule } from '@jperezmart/nest-mongodb';
import { POST_TEXT_MAX_LENGTH } from '@logpose/contracts/common/post.schemas';
import { DEFAULT_USER_PREFERENCES } from '@logpose/contracts/common/user.schemas';
import { COMMENT_PAGE_SIZE } from '@logpose/contracts/features/comments/schemas';
import { Test, type TestingModule } from '@nestjs/testing';
import { type Db, MongoClient, ObjectId } from 'mongodb';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { mongoClientOptions } from '../../integrations/mongodb/mongodb.config.js';
import type { UserViewer } from '../auth/access.js';
import type { PostDocument } from '../posts/posts.mappers.js';
import type { UserDocument } from '../users/user.mappers.js';
import { CommentsModule } from './comments.module.js';
import { CommentsService } from './comments.service.js';

const DB_NAME = 'test';
const COLLECTIONS = [
  'users',
  'posts',
  'comments',
  'notification_events',
  'notifications',
] as const;

const ids = {
  luffy: new ObjectId(),
  zoro: new ObjectId(),
  buggy: new ObjectId(),
};
const posts = {
  public: new ObjectId(),
  private: new ObjectId(),
  retweet: new ObjectId(),
};

const newUser = (
  _id: ObjectId,
  username: string,
  extra: Partial<UserDocument> = {},
): UserDocument => ({
  _id,
  username,
  firstName: 'Monkey',
  lastName: 'D.',
  email: `${username}@logpose.test`,
  password: 'hash',
  avatar: '/avatars/default.png',
  privacy: {
    showPosts: true,
    showLikes: true,
    showBookmarked: true,
    showComments: true,
  },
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
  ...extra,
});

/** Post de luffy. */
const newPost = (
  _id: ObjectId,
  extra: Partial<PostDocument> = {},
): PostDocument => ({
  _id,
  text: 'Seré el Rey de los Piratas',
  userId: ids.luffy,
  images: [],
  visibility: 'public',
  isDeleted: false,
  isRetweet: false,
  isReply: false,
  language: 'es',
  likes: [],
  bookmarks: [],
  likesCount: 0,
  bookmarksCount: 0,
  commentsCount: 0,
  retweetsCount: 0,
  hashtags: [],
  mentions: [],
  retweets: [],
  createdAt: new Date(),
  updatedAt: new Date(),
  ...extra,
});

const viewerOf = (id: ObjectId): UserViewer => ({
  kind: 'user',
  id: id.toString(),
  role: 'user',
});
const luffy = viewerOf(ids.luffy);
const zoro = viewerOf(ids.zoro);
const postId = posts.public.toString();

let replSet: MongoMemoryReplSet;
let moduleRef: TestingModule;
let client: MongoClient;
let db: Db;
let service: CommentsService;

beforeAll(async () => {
  // Las transacciones exigen replica set.
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  moduleRef = await Test.createTestingModule({
    imports: [
      MongoModule.forRoot(replSet.getUri(), {
        dbName: DB_NAME,
        ...mongoClientOptions,
      }),
      CommentsModule,
    ],
  }).compile();
  await moduleRef.init();
  service = moduleRef.get(CommentsService);

  // Cliente aparte para sembrar sin pasar por el código bajo prueba.
  client = await MongoClient.connect(replSet.getUri(), mongoClientOptions);
  db = client.db(DB_NAME);
}, 120_000);

afterAll(async () => {
  await client.close();
  await moduleRef.close();
  await replSet.stop();
});

beforeEach(async () => {
  await Promise.all(
    COLLECTIONS.map(name => db.collection(name).deleteMany({})),
  );
  await db
    .collection<UserDocument>('users')
    .insertMany([
      newUser(ids.luffy, 'luffy'),
      newUser(ids.zoro, 'zoro'),
      newUser(ids.buggy, 'buggy'),
    ]);
  await db
    .collection<PostDocument>('posts')
    .insertMany([
      newPost(posts.public),
      newPost(posts.private, { visibility: 'private' }),
      newPost(posts.retweet, { isRetweet: true, retweetOf: posts.public }),
    ]);
});

const comment = (viewer: UserViewer, text: string) =>
  service.create(postId, viewer, { text });

/** Id del comentario más nuevo del post. */
const lastId = async () => (await service.list(postId, luffy)).comments[0]!._id;

describe('CommentsService.create', () => {
  it('guarda el comentario y sube el contador del post', async () => {
    await comment(zoro, 'Y yo el mejor espadachín');

    await expect(comment(luffy, 'Vamos')).resolves.toEqual({
      commentsCount: 2,
    });
    await expect(
      db.collection('posts').findOne({ _id: posts.public }),
    ).resolves.toMatchObject({ commentsCount: 2 });
    await expect(
      db.collection('comments').findOne({ author: ids.luffy }),
    ).resolves.toMatchObject({ postId: posts.public, text: 'Vamos' });
  });

  it('el contador no suma los de una cuenta suspendida', async () => {
    await comment(viewerOf(ids.buggy), 'Soy el gran capitán Buggy');
    await db
      .collection('users')
      .updateOne({ _id: ids.buggy }, { $set: { isActive: false } });

    await expect(comment(zoro, 'Hola')).resolves.toEqual({ commentsCount: 1 });
  });

  it('deja en la cola el aviso al autor del post, con su comentario', async () => {
    await comment(zoro, 'Y yo el mejor espadachín');
    const saved = await db.collection('comments').findOne({});

    await expect(
      db.collection('notification_events').find().toArray(),
    ).resolves.toMatchObject([
      {
        notification: {
          type: 'comment',
          to: luffy.id,
          from: zoro.id,
          postId,
          commentId: saved!._id.toString(),
        },
      },
    ]);
  });

  it('dos a la vez cuentan los dos', async () => {
    await Promise.all([comment(zoro, 'Uno'), comment(luffy, 'Dos')]);

    await expect(
      db.collection('posts').findOne({ _id: posts.public }),
    ).resolves.toMatchObject({ commentsCount: 2 });
  });

  it.each([
    ['un post privado ajeno', posts.private],
    ['un retweet', posts.retweet],
  ])('en %s lanza POST_NOT_FOUND', async (_name, id) => {
    await expect(
      service.create(id.toString(), zoro, { text: 'Hola' }),
    ).rejects.toMatchObject({ code: 'POST_NOT_FOUND' });
  });

  it('un texto más largo que el de un post lanza FORBIDDEN', async () => {
    await expect(
      comment(zoro, 'a'.repeat(POST_TEXT_MAX_LENGTH + 1)),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});

describe('CommentsService: imágenes', () => {
  const images = ['https://example.com/mapa.webp'];

  it('salen con su comentario', async () => {
    await service.create(postId, zoro, { text: 'Me he perdido', images });

    await expect(service.list(postId, luffy)).resolves.toMatchObject({
      comments: [{ text: 'Me he perdido', images }],
    });
  });

  it('un invitado comenta, pero con imágenes lanza FORBIDDEN', async () => {
    await db
      .collection('users')
      .updateOne({ _id: ids.zoro }, { $set: { guestExpiresAt: new Date() } });

    await expect(
      service.create(postId, zoro, { text: 'Hola', images }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
    await expect(comment(zoro, 'Hola')).resolves.toEqual({ commentsCount: 1 });
  });
});

describe('CommentsService.list', () => {
  const textsFor = async (viewer: UserViewer) =>
    (await service.list(postId, viewer)).comments.map(row =>
      row.status === 'visible' ? row.text : row.status,
    );

  it('sin sesión llegan los más nuevos primero, con su autor', async () => {
    await comment(zoro, 'Y yo el mejor espadachín');
    await comment(luffy, 'Vamos');

    await expect(
      service.list(postId, { kind: 'anonymous' }),
    ).resolves.toMatchObject({
      comments: [
        { text: 'Vamos', author: { username: 'luffy' } },
        { text: 'Y yo el mejor espadachín', author: { username: 'zoro' } },
      ],
      nextCursor: null,
    });
  });

  it('los de un post privado ajeno lanzan POST_NOT_FOUND', async () => {
    await expect(
      service.list(posts.private.toString(), zoro),
    ).rejects.toMatchObject({ code: 'POST_NOT_FOUND' });
  });

  it('los de una cuenta suspendida solo los ve el admin', async () => {
    await comment(viewerOf(ids.buggy), 'Soy el gran capitán Buggy');
    await comment(zoro, 'Hola');
    await db
      .collection('users')
      .updateOne({ _id: ids.buggy }, { $set: { isActive: false } });

    await expect(textsFor(luffy)).resolves.toEqual(['Hola']);
    await expect(textsFor({ ...luffy, role: 'admin' })).resolves.toEqual([
      'Hola',
      'Soy el gran capitán Buggy',
    ]);
  });

  it('la segunda página sigue donde acaba la primera, sin repetir', async () => {
    for (let index = 0; index <= COMMENT_PAGE_SIZE; index++) {
      await comment(zoro, String(index));
    }

    const first = await service.list(postId, zoro);
    const second = await service.list(postId, zoro, {
      cursor: first.nextCursor!,
    });

    expect(first.comments).toHaveLength(COMMENT_PAGE_SIZE);
    expect(second).toMatchObject({
      comments: [{ text: '0' }],
      nextCursor: null,
    });
  });
});

describe('CommentsService: respuestas', () => {
  const reply = (parentId: string, viewer: UserViewer, text: string) =>
    service.create(postId, viewer, { text, parentId });
  /** Avisos que deja en la cola la respuesta de buggy a un comentario de `author`. */
  const noticesOfReplyTo = async (author: UserViewer) => {
    await comment(author, 'Me he perdido');
    const id = await lastId();
    await db.collection('notification_events').deleteMany({});
    await reply(id, viewerOf(ids.buggy), 'Otra vez');

    const events = await db.collection('notification_events').find().toArray();
    return events.map(({ notification }) => [
      notification.type,
      notification.to,
    ]);
  };
  const replies = (parentId: string, viewer: UserViewer = luffy) =>
    service.list(postId, viewer, { parentId });

  it('salen bajo su comentario, de la más vieja a la más nueva, y no en la lista', async () => {
    await comment(zoro, 'Me he perdido');
    const id = await lastId();
    await reply(id, luffy, 'Otra vez');

    await expect(reply(id, zoro, 'Es el mapa')).resolves.toEqual({
      commentsCount: 3,
    });
    await expect(service.list(postId, luffy)).resolves.toMatchObject({
      comments: [{ _id: id, repliesCount: 2 }],
    });
    await expect(replies(id)).resolves.toMatchObject({
      comments: [{ text: 'Otra vez' }, { text: 'Es el mapa' }],
      nextCursor: null,
    });
  });

  it('avisa a quien le responden y al autor del post', async () => {
    await expect(noticesOfReplyTo(zoro)).resolves.toEqual([
      ['reply', zoro.id],
      ['comment', luffy.id],
    ]);
  });

  it('si le responden al autor del post, recibe un solo aviso', async () => {
    await expect(noticesOfReplyTo(luffy)).resolves.toEqual([
      ['reply', luffy.id],
    ]);
  });

  it('la segunda página sigue donde acaba la primera', async () => {
    await comment(zoro, 'Me he perdido');
    const id = await lastId();
    for (let index = 0; index <= COMMENT_PAGE_SIZE; index++) {
      await reply(id, luffy, String(index));
    }

    const { nextCursor } = await replies(id);

    await expect(
      service.list(postId, luffy, { parentId: id, cursor: nextCursor! }),
    ).resolves.toMatchObject({
      comments: [{ text: String(COMMENT_PAGE_SIZE) }],
      nextCursor: null,
    });
  });

  it('las de una cuenta suspendida ni salen ni cuentan', async () => {
    await comment(zoro, 'Me he perdido');
    const id = await lastId();
    await reply(id, viewerOf(ids.buggy), 'Ja, ja');
    await db
      .collection('users')
      .updateOne({ _id: ids.buggy }, { $set: { isActive: false } });

    await expect(service.list(postId, luffy)).resolves.toMatchObject({
      comments: [{ repliesCount: 0 }],
    });
    await expect(replies(id)).resolves.toMatchObject({ comments: [] });
  });

  it('un comentario borrado con respuestas deja su hueco, sin texto ni autor, hasta que no le queda ninguna', async () => {
    await comment(zoro, 'Me he perdido');
    const id = await lastId();
    await reply(id, luffy, 'Otra vez');

    await expect(service.delete(id, zoro)).resolves.toEqual({
      commentsCount: 1,
    });
    await expect(service.list(postId, luffy)).resolves.toEqual({
      comments: [{ _id: id, status: 'deleted', repliesCount: 1 }],
      nextCursor: null,
    });
    const { comments } = await replies(id);
    expect(comments).toMatchObject([{ text: 'Otra vez' }]);

    await service.delete(comments[0]!._id, luffy);
    await expect(service.list(postId, luffy)).resolves.toMatchObject({
      comments: [],
    });
  });

  it('el de una cuenta suspendida con respuestas deja su hueco, salvo para el admin', async () => {
    await comment(viewerOf(ids.buggy), 'Soy el gran capitán Buggy');
    const id = await lastId();
    await reply(id, luffy, 'Quién');
    await db
      .collection('users')
      .updateOne({ _id: ids.buggy }, { $set: { isActive: false } });

    await expect(service.list(postId, zoro)).resolves.toMatchObject({
      comments: [{ _id: id, status: 'suspended', repliesCount: 1 }],
    });
    await expect(
      service.list(postId, { ...luffy, role: 'admin' }),
    ).resolves.toMatchObject({
      comments: [{ status: 'visible', text: 'Soy el gran capitán Buggy' }],
    });
  });

  it('a una respuesta no se responde: COMMENT_NOT_FOUND', async () => {
    await comment(zoro, 'Me he perdido');
    const id = await lastId();
    await reply(id, luffy, 'Otra vez');
    const { comments } = await replies(id);

    await expect(
      reply(comments[0]!._id, zoro, 'Es el mapa'),
    ).rejects.toMatchObject({ code: 'COMMENT_NOT_FOUND' });
  });

  it('a un comentario de otro post no se responde desde este: COMMENT_NOT_FOUND', async () => {
    await service.create(posts.private.toString(), luffy, {
      text: 'Solo para mí',
    });
    const { comments } = await service.list(posts.private.toString(), luffy);

    await expect(reply(comments[0]!._id, luffy, 'Hola')).rejects.toMatchObject({
      code: 'COMMENT_NOT_FOUND',
    });
  });

  it('a un comentario de una cuenta suspendida no se responde: COMMENT_NOT_FOUND', async () => {
    await comment(viewerOf(ids.buggy), 'Soy el gran capitán Buggy');
    const id = await lastId();
    await db
      .collection('users')
      .updateOne({ _id: ids.buggy }, { $set: { isActive: false } });

    await expect(reply(id, zoro, 'Quién')).rejects.toMatchObject({
      code: 'COMMENT_NOT_FOUND',
    });
  });
});

describe('CommentsService.toggleLike', () => {
  const like = async (viewer: UserViewer) =>
    service.toggleLike(await lastId(), viewer);

  it('lo da, sale en la lista solo como suyo, y otra vez lo quita', async () => {
    await comment(zoro, 'Me he perdido');

    await expect(like(luffy)).resolves.toEqual({
      likesCount: 1,
      userLiked: true,
    });
    await expect(service.list(postId, luffy)).resolves.toMatchObject({
      comments: [{ likesCount: 1, userLiked: true }],
    });
    await expect(
      service.list(postId, { kind: 'anonymous' }),
    ).resolves.toMatchObject({
      comments: [{ likesCount: 1, userLiked: false }],
    });
    await expect(like(luffy)).resolves.toEqual({
      likesCount: 0,
      userLiked: false,
    });
  });

  it('darlo avisa al autor del comentario; quitarlo, no', async () => {
    await comment(zoro, 'Me he perdido');
    const commentId = await lastId();
    await db.collection('notification_events').deleteMany({});

    await like(luffy);
    await like(luffy);

    const events = await db.collection('notification_events').find().toArray();
    expect(events.map(({ notification }) => notification)).toEqual([
      { type: 'comment_like', to: zoro.id, from: luffy.id, postId, commentId },
    ]);
  });

  it('el de una cuenta suspendida no cuenta', async () => {
    await comment(zoro, 'Me he perdido');
    await like(viewerOf(ids.buggy));
    await db
      .collection('users')
      .updateOne({ _id: ids.buggy }, { $set: { isActive: false } });

    await expect(service.list(postId, zoro)).resolves.toMatchObject({
      comments: [{ likesCount: 0 }],
    });
    await expect(like(luffy)).resolves.toMatchObject({ likesCount: 1 });
  });

  it('en un comentario de una cuenta suspendida lanza COMMENT_NOT_FOUND', async () => {
    await comment(viewerOf(ids.buggy), 'Soy el gran capitán Buggy');
    const id = await lastId();
    await db
      .collection('users')
      .updateOne({ _id: ids.buggy }, { $set: { isActive: false } });

    await expect(service.toggleLike(id, luffy)).rejects.toMatchObject({
      code: 'COMMENT_NOT_FOUND',
    });
  });

  it('en un post que no ve lanza POST_NOT_FOUND', async () => {
    await service.create(posts.private.toString(), luffy, {
      text: 'Solo para mí',
    });
    const { comments } = await service.list(posts.private.toString(), luffy);

    await expect(
      service.toggleLike(comments[0]!._id, zoro),
    ).rejects.toMatchObject({ code: 'POST_NOT_FOUND' });
  });
});

describe('CommentsService.delete', () => {
  it.each([
    ['su autor', zoro],
    ['el admin', { ...viewerOf(ids.buggy), role: 'admin' } as const],
  ])('%s lo borra: baja el contador y deja de salir', async (_name, viewer) => {
    await comment(luffy, 'Vamos');
    await comment(zoro, 'Me he perdido');

    await expect(service.delete(await lastId(), viewer)).resolves.toEqual({
      commentsCount: 1,
    });
    await expect(
      db.collection('posts').findOne({ _id: posts.public }),
    ).resolves.toMatchObject({ commentsCount: 1 });
    await expect(service.list(postId, zoro)).resolves.toMatchObject({
      comments: [{ text: 'Vamos' }],
    });
  });

  it('retira sus avisos, en la cola y entregados, y deja los de los demás', async () => {
    await comment(zoro, 'Me he perdido');
    const id = await lastId();
    await comment(zoro, 'Otra vez');
    const kept = await lastId();
    await db.collection('notifications').insertMany(
      [id, kept].map(_id => ({
        type: 'comment',
        to: ids.luffy,
        from: ids.zoro,
        postId: posts.public,
        commentId: new ObjectId(_id),
      })),
    );

    await service.delete(id, zoro);

    await expect(
      db.collection('notifications').find().toArray(),
    ).resolves.toMatchObject([{ commentId: new ObjectId(kept) }]);
    await expect(
      db.collection('notification_events').find().toArray(),
    ).resolves.toMatchObject([{ notification: { commentId: kept } }]);
  });

  it('el de otro lanza FORBIDDEN, aunque el post sea suyo', async () => {
    await comment(zoro, 'Me he perdido');

    await expect(service.delete(await lastId(), luffy)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });

  it('uno ya borrado lanza COMMENT_NOT_FOUND', async () => {
    await comment(zoro, 'Me he perdido');
    const id = await lastId();
    await service.delete(id, zoro);

    await expect(service.delete(id, zoro)).rejects.toMatchObject({
      code: 'COMMENT_NOT_FOUND',
    });
  });
});
