import 'reflect-metadata';

import { MongoModule } from '@jperezmart/nest-mongodb';
import { DEFAULT_USER_PREFERENCES } from '@logpose/contracts/common/user.schemas';
import { Test, type TestingModule } from '@nestjs/testing';
import { type Db, MongoClient, ObjectId } from 'mongodb';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { mongoClientOptions } from '../../integrations/mongodb/mongodb.config.js';
import type { UserViewer } from '../auth/access.js';
import type { CommentDocument } from '../comments/comments.persistence.js';
import type { PostDocument } from '../posts/posts.mappers.js';
import type { UserDocument } from '../users/user.mappers.js';
import { ModerationModule } from './moderation.module.js';
import { ModerationService } from './moderation.service.js';

const DB_NAME = 'test';
const COLLECTIONS = [
  'users',
  'posts',
  'comments',
  'warnings',
  'account_notices',
] as const;

const ids = { admin: new ObjectId(), buggy: new ObjectId() };
const posts = { buggy: new ObjectId(), retweet: new ObjectId() };

const newUser = (
  _id: ObjectId,
  username: string,
  role: UserDocument['role'] = 'user',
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
  role,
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
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
});

const newPost = (
  _id: ObjectId,
  extra: Partial<PostDocument> = {},
): PostDocument => ({
  _id,
  text: 'Soy el gran capitán Buggy',
  userId: ids.buggy,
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
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  ...extra,
});

const viewerOf = (id: ObjectId, role: UserViewer['role']): UserViewer => ({
  kind: 'user',
  id: id.toString(),
  role,
});
const admin = viewerOf(ids.admin, 'admin');
const buggy = viewerOf(ids.buggy, 'user');
const buggyId = ids.buggy.toString();

let replSet: MongoMemoryReplSet;
let moduleRef: TestingModule;
let client: MongoClient;
let db: Db;
let service: ModerationService;

const warnBuggy = (reason = 'Insultos') =>
  service.warn(admin, { userId: buggyId, reason });

beforeAll(async () => {
  // Las transacciones exigen replica set.
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  moduleRef = await Test.createTestingModule({
    imports: [
      MongoModule.forRoot(replSet.getUri(), {
        dbName: DB_NAME,
        ...mongoClientOptions,
      }),
      ModerationModule,
    ],
  }).compile();
  await moduleRef.init();
  service = moduleRef.get(ModerationService);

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
      newUser(ids.admin, 'admin', 'admin'),
      newUser(ids.buggy, 'buggy'),
    ]);
  await db.collection<PostDocument>('posts').insertMany([
    newPost(posts.buggy),
    newPost(posts.retweet, {
      userId: ids.admin,
      text: '',
      isRetweet: true,
      retweetOf: posts.buggy,
    }),
  ]);
});

describe('ModerationService.warn', () => {
  it('el aviso sale en su ficha y en sus novedades como el primero', async () => {
    const moderation = await warnBuggy();

    expect(moderation).toEqual({
      isActive: true,
      warnings: [
        {
          _id: expect.any(String),
          reason: 'Insultos',
          post: null,
          createdAt: expect.any(String),
          retired: null,
        },
      ],
    });
    await expect(service.notices(buggy)).resolves.toEqual({
      notices: [
        {
          _id: expect.any(String),
          kind: 'warning',
          reason: 'Insultos',
          postText: null,
          activeCount: 1,
          createdAt: expect.any(String),
        },
      ],
    });
  });

  it('por un post guarda la copia de su texto y no lo borra', async () => {
    const { warnings } = await service.warn(admin, {
      postId: posts.buggy.toString(),
      reason: 'Spam',
      deletePost: false,
    });

    expect(warnings[0]?.post).toEqual({
      _id: posts.buggy.toString(),
      text: 'Soy el gran capitán Buggy',
    });
    await expect(service.notices(buggy)).resolves.toMatchObject({
      notices: [{ postText: 'Soy el gran capitán Buggy' }],
    });
    await expect(
      db.collection('posts').findOne({ _id: posts.buggy }),
    ).resolves.toMatchObject({ isDeleted: false });
  });

  it('por un retweet avisa al autor del original, con su texto', async () => {
    const { warnings } = await service.warn(admin, {
      postId: posts.retweet.toString(),
      reason: 'Spam',
      deletePost: false,
    });

    expect(warnings[0]?.post?._id).toBe(posts.buggy.toString());
    await expect(service.notices(buggy)).resolves.toMatchObject({
      notices: [{ kind: 'warning' }],
    });
  });

  it('«borrar y avisar» sobre un post lo borra y guarda la copia', async () => {
    await db
      .collection('notifications')
      .insertOne({ type: 'like', to: ids.buggy, postId: posts.buggy });
    const { warnings } = await service.warn(admin, {
      postId: posts.buggy.toString(),
      reason: 'Spam',
      deletePost: true,
    });

    expect(warnings[0]?.post?.text).toBe('Soy el gran capitán Buggy');
    await expect(
      db.collection('posts').findOne({ _id: posts.buggy }),
    ).resolves.toMatchObject({ isDeleted: true });
    await expect(db.collection('notifications').countDocuments()).resolves.toBe(
      0,
    );
  });

  it('«borrar y avisar» sobre un retweet borra el original y sus retweets', async () => {
    await service.warn(admin, {
      postId: posts.retweet.toString(),
      reason: 'Spam',
      deletePost: true,
    });

    await expect(
      db.collection('posts').countDocuments({ isDeleted: false }),
    ).resolves.toBe(0);
  });

  it('un post borrado da POST_NOT_FOUND', async () => {
    await db
      .collection('posts')
      .updateOne({ _id: posts.buggy }, { $set: { isDeleted: true } });

    await expect(
      service.warn(admin, {
        postId: posts.buggy.toString(),
        reason: 'Spam',
        deletePost: false,
      }),
    ).rejects.toMatchObject({ code: 'POST_NOT_FOUND' });
  });

  it('al tercero suspende la cuenta y la novedad dice el tercero', async () => {
    await warnBuggy('Uno');
    await warnBuggy('Dos');
    const moderation = await warnBuggy('Tres');

    expect(moderation.isActive).toBe(false);
    await expect(service.notices(buggy)).resolves.toMatchObject({
      notices: [{ reason: 'Tres', activeCount: 3 }, {}, {}],
    });
  });

  it('a una cuenta suspendida da USER_SUSPENDED', async () => {
    await db
      .collection('users')
      .updateOne({ _id: ids.buggy }, { $set: { isActive: false } });

    await expect(warnBuggy()).rejects.toMatchObject({
      code: 'USER_SUSPENDED',
    });
  });

  it('al admin no se le avisa', async () => {
    await expect(
      service.warn(admin, { userId: ids.admin.toString(), reason: 'x' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('un usuario normal no puede avisar', async () => {
    await expect(
      service.warn(buggy, { userId: buggyId, reason: 'x' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('a una cuenta que no existe da USER_NOT_FOUND', async () => {
    await expect(
      service.warn(admin, { userId: new ObjectId().toString(), reason: 'x' }),
    ).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
  });
});

describe('ModerationService.retire', () => {
  const retire = (id: string, reason = 'Fue un error') =>
    service.retire(admin, id, { reason });

  it('el aviso queda retirado con su motivo y le llega la novedad', async () => {
    const { warnings } = await warnBuggy('Insultos');

    const moderation = await retire(warnings[0]!._id);

    expect(moderation.warnings[0]?.retired).toEqual({
      reason: 'Fue un error',
      at: expect.any(String),
    });
    await expect(service.notices(buggy)).resolves.toMatchObject({
      notices: [
        {
          kind: 'warning_retired',
          reason: 'Fue un error',
          warningReason: 'Insultos',
        },
        { kind: 'warning' },
      ],
    });
  });

  it('un retirado deja de contar: con dos más no suspende', async () => {
    const { warnings } = await warnBuggy();
    await retire(warnings[0]!._id);
    await warnBuggy();

    await expect(warnBuggy()).resolves.toMatchObject({ isActive: true });
  });

  it('si baja de tres, reactiva la cuenta y se lo dice', async () => {
    await warnBuggy();
    await warnBuggy();
    const { warnings } = await warnBuggy();

    const moderation = await retire(warnings[0]!._id);

    expect(moderation.isActive).toBe(true);
    await expect(service.notices(buggy)).resolves.toMatchObject({
      notices: [
        { kind: 'reactivated', activeCount: 2 },
        { kind: 'warning_retired' },
        {},
        {},
        {},
      ],
    });
  });

  it('uno ya retirado da WARNING_ALREADY_RETIRED', async () => {
    const { warnings } = await warnBuggy();
    await retire(warnings[0]!._id);

    await expect(retire(warnings[0]!._id)).rejects.toMatchObject({
      code: 'WARNING_ALREADY_RETIRED',
    });
  });

  it('uno que no existe da WARNING_NOT_FOUND', async () => {
    await expect(retire(new ObjectId().toString())).rejects.toMatchObject({
      code: 'WARNING_NOT_FOUND',
    });
  });

  it('un usuario normal no puede retirar', async () => {
    const { warnings } = await warnBuggy();

    await expect(
      service.retire(buggy, warnings[0]!._id, { reason: 'x' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });
});

describe('ModerationService.reactivate', () => {
  const suspendBuggy = async () => {
    await warnBuggy();
    await warnBuggy();
    await warnBuggy();
  };

  it('reactiva, deja los avisos y se lo dice', async () => {
    await suspendBuggy();

    const moderation = await service.reactivate(admin, buggyId);

    expect(moderation.isActive).toBe(true);
    expect(moderation.warnings).toHaveLength(3);
    await expect(service.notices(buggy)).resolves.toMatchObject({
      notices: [{ kind: 'reactivated', activeCount: 3 }, {}, {}, {}],
    });
  });

  it('el siguiente aviso la vuelve a suspender', async () => {
    await suspendBuggy();
    await service.reactivate(admin, buggyId);

    await expect(warnBuggy()).resolves.toMatchObject({ isActive: false });
  });

  it('sus likes, guardados y retweets dejan de contar al suspenderla y vuelven al reactivarla', async () => {
    const postId = new ObjectId();
    const retweetId = new ObjectId();
    const otherId = new ObjectId();
    await db.collection<PostDocument>('posts').insertMany([
      newPost(postId, {
        userId: otherId,
        likes: [ids.buggy, otherId],
        likesCount: 2,
        bookmarks: [ids.buggy, otherId],
        bookmarksCount: 2,
        retweets: [retweetId, new ObjectId()],
        retweetsCount: 2,
      }),
      newPost(retweetId, { isRetweet: true, retweetOf: postId }),
    ]);
    const counts = () =>
      db.collection<PostDocument>('posts').findOne(
        { _id: postId },
        {
          projection: {
            _id: 0,
            likesCount: 1,
            bookmarksCount: 1,
            retweetsCount: 1,
          },
        },
      );

    await suspendBuggy();
    await expect(counts()).resolves.toEqual({
      likesCount: 1,
      bookmarksCount: 1,
      retweetsCount: 1,
    });

    await service.reactivate(admin, buggyId);
    await expect(counts()).resolves.toEqual({
      likesCount: 2,
      bookmarksCount: 2,
      retweetsCount: 2,
    });
  });

  it('sus comentarios dejan de contar al suspenderla y vuelven al reactivarla', async () => {
    const postId = new ObjectId();
    await db
      .collection<PostDocument>('posts')
      .insertOne(newPost(postId, { userId: ids.admin, commentsCount: 2 }));
    await db.collection<Partial<CommentDocument>>('comments').insertMany([
      { postId, author: ids.buggy, isDeleted: false },
      { postId, author: ids.buggy, isDeleted: true },
      { postId, author: ids.admin, isDeleted: false },
    ]);
    const commentsCount = async () =>
      (await db.collection('posts').findOne({ _id: postId }))?.commentsCount;

    await suspendBuggy();
    await expect(commentsCount()).resolves.toBe(1);

    await service.reactivate(admin, buggyId);
    await expect(commentsCount()).resolves.toBe(2);
  });

  it('una cuenta activa da USER_NOT_SUSPENDED', async () => {
    await expect(service.reactivate(admin, buggyId)).rejects.toMatchObject({
      code: 'USER_NOT_SUSPENDED',
    });
  });

  it('una cuenta que no existe da USER_NOT_FOUND', async () => {
    await expect(
      service.reactivate(admin, new ObjectId().toString()),
    ).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
  });

  it('un usuario normal no puede reactivar', async () => {
    await expect(service.reactivate(buggy, buggyId)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });
});

describe('ModerationService.get', () => {
  it('da el estado y los avisos, del más nuevo al más viejo', async () => {
    await warnBuggy('Primero');
    await warnBuggy('Segundo');

    await expect(service.get(admin, buggyId)).resolves.toMatchObject({
      isActive: true,
      warnings: [{ reason: 'Segundo' }, { reason: 'Primero' }],
    });
  });

  it('una cuenta que no existe da USER_NOT_FOUND', async () => {
    await expect(
      service.get(admin, new ObjectId().toString()),
    ).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
  });

  it('un usuario normal no puede verla', async () => {
    await expect(service.get(buggy, buggyId)).rejects.toMatchObject({
      code: 'FORBIDDEN',
    });
  });
});

describe('ModerationService.notices', () => {
  it('cada uno ve solo las suyas', async () => {
    await warnBuggy();

    await expect(service.notices(admin)).resolves.toEqual({ notices: [] });
  });

  it('«Entendido» la guarda como vista, no la borra', async () => {
    await warnBuggy();
    const { notices } = await service.notices(buggy);

    await service.acknowledgeNotices(buggy, { upTo: notices[0]!._id });

    await expect(
      db.collection('account_notices').findOne({}),
    ).resolves.toMatchObject({ seenAt: expect.any(Date) });
  });

  it('«Entendido» quita hasta la que vio y deja la que llegó después', async () => {
    await warnBuggy('Visto');
    const { notices } = await service.notices(buggy);
    await warnBuggy('Llegó después');

    await expect(
      service.acknowledgeNotices(buggy, { upTo: notices[0]!._id }),
    ).resolves.toEqual({ ok: true });
    await expect(service.notices(buggy)).resolves.toMatchObject({
      notices: [{ reason: 'Llegó después' }],
    });
  });

  it('«Entendido» no toca las de otra cuenta', async () => {
    await warnBuggy();
    const { notices } = await service.notices(buggy);

    await service.acknowledgeNotices(admin, { upTo: notices[0]!._id });

    await expect(service.notices(buggy)).resolves.toMatchObject({
      notices: [{ kind: 'warning' }],
    });
  });
});
