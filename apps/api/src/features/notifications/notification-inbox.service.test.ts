import 'reflect-metadata';

import { MongoModule } from '@jperezmart/nest-mongodb';
import { DEFAULT_USER_PREFERENCES } from '@logpose/contracts/common/user.schemas';
import { NOTIFICATION_PAGE_SIZE } from '@logpose/contracts/features/notifications/schemas';
import { Test, type TestingModule } from '@nestjs/testing';
import { type Db, MongoClient, ObjectId } from 'mongodb';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { mongoClientOptions } from '../../integrations/mongodb/mongodb.config.js';
import type { UserViewer } from '../auth/access.js';
import { NotificationInboxModule } from './notification-inbox.module.js';
import { NotificationInboxService } from './notification-inbox.service.js';
import type { NotificationDocument } from './notifications.persistence.js';

const DB_NAME = 'test';

const luffy = new ObjectId();
const zoro = new ObjectId();
const buggy = new ObjectId();
const postId = new ObjectId();
const commentId = new ObjectId();

const viewer: UserViewer = {
  kind: 'user',
  id: luffy.toString(),
  role: 'user',
};

const newUser = (_id: ObjectId, username: string) => ({
  _id,
  username,
  email: `${username}@logpose.test`,
  firstName: 'Monkey',
  lastName: 'D.',
  verified: false,
  isActive: true,
  following: [],
  preferences: DEFAULT_USER_PREFERENCES,
});

const newNotification = (
  extra: Partial<NotificationDocument> = {},
): NotificationDocument => ({
  _id: new ObjectId(),
  type: 'like',
  to: luffy,
  from: zoro,
  postId,
  read: false,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...extra,
});

let mongod: MongoMemoryServer;
let moduleRef: TestingModule;
let client: MongoClient;
let db: Db;
let inbox: NotificationInboxService;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  moduleRef = await Test.createTestingModule({
    imports: [
      MongoModule.forRoot(mongod.getUri(), {
        dbName: DB_NAME,
        ...mongoClientOptions,
      }),
      NotificationInboxModule,
    ],
  }).compile();
  await moduleRef.init();
  inbox = moduleRef.get(NotificationInboxService);
  client = await MongoClient.connect(mongod.getUri(), mongoClientOptions);
  db = client.db(DB_NAME);
}, 120_000);

afterAll(async () => {
  await client.close();
  await moduleRef.close();
  await mongod.stop();
});

const seed = (...rows: NotificationDocument[]) =>
  db.collection<NotificationDocument>('notifications').insertMany(rows);

beforeEach(async () => {
  await Promise.all(
    ['users', 'posts', 'comments', 'notifications'].map(name =>
      db.collection(name).deleteMany({}),
    ),
  );
  await db
    .collection('users')
    .insertMany([
      newUser(luffy, 'luffy'),
      newUser(zoro, 'zoro'),
      newUser(buggy, 'buggy'),
    ]);
  await db.collection('posts').insertOne({
    _id: postId,
    userId: luffy,
    text: 'Seré el Rey de los Piratas',
    visibility: 'public',
    isDeleted: false,
  });
  await db.collection('comments').insertOne({
    _id: commentId,
    postId,
    author: zoro,
    text: 'Me he perdido',
    isDeleted: false,
  });
});

describe('NotificationInboxService.list', () => {
  it('llegan las propias, la más nueva primero, con el texto de su post o comentario', async () => {
    await seed(
      newNotification(),
      newNotification({ type: 'comment', commentId }),
      newNotification({ type: 'follow', postId: undefined }),
      newNotification({ to: zoro, from: luffy }),
    );

    const { notifications, nextCursor } = await inbox.list(viewer, {});

    expect(nextCursor).toBeNull();
    expect(notifications).toMatchObject([
      { type: 'follow', from: { username: 'zoro' } },
      { type: 'comment', postId: postId.toString(), excerpt: 'Me he perdido' },
      { type: 'like', excerpt: 'Seré el Rey de los Piratas' },
    ]);
    expect(notifications[0]).not.toHaveProperty('postId');
  });

  it('de un post que ya no se puede ver no sale ni el texto ni el enlace', async () => {
    await db
      .collection('posts')
      .updateOne(
        { _id: postId },
        { $set: { userId: zoro, visibility: 'private' } },
      );
    await seed(newNotification({ type: 'reply', commentId }));

    const { notifications } = await inbox.list(viewer, {});

    expect(notifications).toMatchObject([{ type: 'reply' }]);
    expect(notifications[0]).not.toHaveProperty('postId');
    expect(notifications[0]).not.toHaveProperty('excerpt');
  });

  it('las de una cuenta suspendida solo las ve el admin', async () => {
    await db
      .collection('users')
      .updateOne({ _id: buggy }, { $set: { isActive: false } });
    await seed(newNotification({ from: buggy }));

    await expect(inbox.list(viewer, {})).resolves.toMatchObject({
      notifications: [],
    });
    await expect(
      inbox.list({ ...viewer, role: 'admin' }, {}),
    ).resolves.toMatchObject({ notifications: [{ type: 'like' }] });
  });

  it('la segunda página sigue donde acaba la primera', async () => {
    // Un post distinto en cada una: el índice único no admite repetidas.
    const rows = Array.from({ length: NOTIFICATION_PAGE_SIZE + 1 }, () =>
      newNotification({ postId: new ObjectId() }),
    );
    await seed(...rows);

    const first = await inbox.list(viewer, {});
    const second = await inbox.list(viewer, { cursor: first.nextCursor! });

    expect(first.notifications).toHaveLength(NOTIFICATION_PAGE_SIZE);
    expect(second).toMatchObject({
      notifications: [{ _id: rows[0]!._id.toString() }],
      nextCursor: null,
    });
  });
});

describe('NotificationInboxService: sin leer', () => {
  it('marcar hasta una deja sin leer las que llegaron después y las ajenas', async () => {
    const [old, seen, late] = [
      newNotification({ postId: new ObjectId() }),
      newNotification(),
      newNotification({ type: 'follow', postId: undefined }),
    ];
    const foreign = newNotification({ to: zoro, from: luffy });
    await seed(old, seen, foreign, late);

    await expect(inbox.unreadCount(viewer)).resolves.toEqual({ count: 3 });
    await expect(inbox.markRead(viewer, seen._id.toString())).resolves.toEqual({
      count: 1,
    });
    await expect(inbox.list(viewer, {})).resolves.toMatchObject({
      notifications: [{ read: false }, { read: true }, { read: true }],
    });
    await expect(
      inbox.unreadCount({ ...viewer, id: zoro.toString() }),
    ).resolves.toEqual({ count: 1 });
  });

  it('no cuenta las de una cuenta suspendida', async () => {
    await db
      .collection('users')
      .updateOne({ _id: buggy }, { $set: { isActive: false } });
    await seed(newNotification(), newNotification({ from: buggy }));

    await expect(inbox.unreadCount(viewer)).resolves.toEqual({ count: 1 });
  });
});
