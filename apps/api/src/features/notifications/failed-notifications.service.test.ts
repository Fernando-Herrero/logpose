import { DEFAULT_USER_PREFERENCES } from '@logpose/contracts/common/user.schemas';
import { type Db, MongoClient, ObjectId } from 'mongodb';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { mongoClientOptions } from '../../integrations/mongodb/mongodb.config.js';
import type { UserViewer } from '../auth/access.js';
import type { UserDocument } from '../users/user.mappers.js';
import { UsersPersistence } from '../users/users.persistence.js';
import { FailedNotificationsService } from './failed-notifications.service.js';
import {
  type NotificationEventDocument,
  NotificationEventsPersistence,
} from './notification-events.persistence.js';

const admin: UserViewer = {
  kind: 'user',
  id: new ObjectId().toString(),
  role: 'admin',
};
const user: UserViewer = { ...admin, role: 'user' };

const newUser = (username: string): UserDocument & { _id: ObjectId } => ({
  _id: new ObjectId(),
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
});

const luffy = newUser('luffy');
const zoro = newUser('zoro');
const postId = new ObjectId().toString();
const failedAt = new Date('2026-12-04T10:00:00Z');

/** Evento como lo deja `fail` al agotar los reintentos. */
const failedEvent = (
  overrides: Partial<NotificationEventDocument> = {},
): NotificationEventDocument => ({
  _id: new ObjectId(),
  notification: {
    type: 'like',
    to: zoro._id.toString(),
    from: luffy._id.toString(),
    postId,
  },
  status: 'failed',
  attempts: 6,
  availableAt: new Date(failedAt.getTime() + 64_000),
  lastError: { message: 'connection lost', at: failedAt },
  createdAt: new Date(failedAt.getTime() - 62_000),
  ...overrides,
});

let mongod: MongoMemoryServer;
let client: MongoClient;
let db: Db;
let service: FailedNotificationsService;

const events = () =>
  db.collection<NotificationEventDocument>('notification_events');

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  client = await MongoClient.connect(mongod.getUri(), mongoClientOptions);
  db = client.db('test');
  service = new FailedNotificationsService(
    new NotificationEventsPersistence(events()),
    new UsersPersistence(db.collection('users')),
  );
  await db.collection<UserDocument>('users').insertMany([luffy, zoro]);
}, 120_000);

afterAll(async () => {
  await client.close();
  await mongod.stop();
});

beforeEach(() => events().deleteMany());

describe('permisos', () => {
  it('un usuario normal recibe FORBIDDEN en todas', async () => {
    const id = new ObjectId().toString();

    for (const call of [
      () => service.list(user, {}),
      () => service.count(user),
      () => service.retryAll(user),
      () => service.retry(id, user),
      () => service.discard(id, user),
    ]) {
      await expect(call()).rejects.toMatchObject({ code: 'FORBIDDEN' });
    }
  });
});

describe('FailedNotificationsService.list', () => {
  it('devuelve solo los fallidos, con quién, a quién, el post y el último error', async () => {
    const event = failedEvent();
    await events().insertMany([
      event,
      failedEvent({ status: 'pending', attempts: 2 }),
    ]);

    const page = await service.list(admin, {});

    expect(page).toEqual({
      notifications: [
        {
          _id: event._id.toString(),
          type: 'like',
          from: expect.objectContaining({ username: 'luffy' }),
          to: expect.objectContaining({ username: 'zoro' }),
          postId:
            event.notification.type === 'like'
              ? event.notification.postId
              : undefined,
          error: 'connection lost',
          failedAt: failedAt.toISOString(),
        },
      ],
      nextCursor: null,
    });
  });

  it('deja la cuenta en null si ya no existe', async () => {
    await events().insertOne(
      failedEvent({
        notification: {
          type: 'follow',
          to: new ObjectId().toString(),
          from: luffy._id.toString(),
        },
      }),
    );

    const { notifications } = await service.list(admin, {});

    expect(notifications[0]).toMatchObject({
      from: { username: 'luffy' },
      to: null,
    });
    expect(notifications[0]).not.toHaveProperty('postId');
  });

  it('pagina de 20 en 20, del más nuevo al más viejo', async () => {
    const all = Array.from({ length: 21 }, () => failedEvent());
    await events().insertMany(all);
    const newestFirst = all.map(e => e._id.toString()).reverse();

    const first = await service.list(admin, {});
    const second = await service.list(admin, {
      cursor: first.nextCursor ?? undefined,
    });

    expect(first.notifications.map(n => n._id)).toEqual(
      newestFirst.slice(0, 20),
    );
    expect(second).toMatchObject({
      notifications: [{ _id: newestFirst[20] }],
      nextCursor: null,
    });
  });
});

describe('FailedNotificationsService.count', () => {
  it('cuenta solo los fallidos', async () => {
    await events().insertMany([
      failedEvent(),
      failedEvent(),
      failedEvent({ status: 'pending' }),
    ]);

    await expect(service.count(admin)).resolves.toEqual({ count: 2 });
  });
});

describe('FailedNotificationsService.retry', () => {
  it('lo devuelve a la cola desde cero, para ya', async () => {
    const event = failedEvent();
    await events().insertOne(event);
    const before = new Date();

    await expect(service.retry(event._id.toString(), admin)).resolves.toEqual({
      ok: true,
    });

    const stored = await events().findOne({ _id: event._id });
    expect(stored).toMatchObject({ status: 'pending', attempts: 0 });
    expect(stored).not.toHaveProperty('lastError');
    expect(stored?.availableAt.getTime()).toBeLessThanOrEqual(Date.now());
    expect(stored?.availableAt.getTime()).toBeGreaterThanOrEqual(
      before.getTime(),
    );
  });

  it('da FAILED_NOTIFICATION_NOT_FOUND si no existe o no ha fallado', async () => {
    const pending = failedEvent({ status: 'pending', attempts: 2 });
    await events().insertOne(pending);

    for (const id of [pending._id, new ObjectId()]) {
      await expect(service.retry(id.toString(), admin)).rejects.toMatchObject({
        code: 'FAILED_NOTIFICATION_NOT_FOUND',
      });
    }
    await expect(events().findOne({ _id: pending._id })).resolves.toMatchObject(
      { attempts: 2 },
    );
  });
});

describe('FailedNotificationsService.retryAll', () => {
  it('devuelve a la cola todos los fallidos y dice cuántos', async () => {
    const pending = failedEvent({ status: 'pending', attempts: 2 });
    await events().insertMany([failedEvent(), failedEvent(), pending]);

    await expect(service.retryAll(admin)).resolves.toEqual({ retried: 2 });

    await expect(service.count(admin)).resolves.toEqual({ count: 0 });
    await expect(events().findOne({ _id: pending._id })).resolves.toMatchObject(
      { attempts: 2 },
    );
  });
});

describe('FailedNotificationsService.discard', () => {
  it('lo borra sin enviarlo', async () => {
    const event = failedEvent();
    await events().insertOne(event);

    await expect(service.discard(event._id.toString(), admin)).resolves.toEqual(
      { ok: true },
    );
    await expect(events().countDocuments()).resolves.toBe(0);
  });

  it('da FAILED_NOTIFICATION_NOT_FOUND si no existe o no ha fallado', async () => {
    const pending = failedEvent({ status: 'pending' });
    await events().insertOne(pending);

    for (const id of [pending._id, new ObjectId()]) {
      await expect(service.discard(id.toString(), admin)).rejects.toMatchObject(
        { code: 'FAILED_NOTIFICATION_NOT_FOUND' },
      );
    }
    await expect(events().countDocuments()).resolves.toBe(1);
  });
});
